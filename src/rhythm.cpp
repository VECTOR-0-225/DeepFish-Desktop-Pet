// g++ rhythm.cpp -std=c++17 -O2 -s -static -lole32 -luuid -o rhythm.exe
// Only render endpoints. Keep samples inside WASAPI. Report band levels, never PCM or titles.
#define NOMINMAX
#include <windows.h>
#include <mmdeviceapi.h>
#include <audiopolicy.h>
#include <endpointvolume.h>
#include <audioclient.h>
#include <wrl/client.h>
#include <string>
#include <vector>
#include <map>
#include <cmath>
#include <cstdio>
#include <algorithm>

// Some MinGW headers only forward declare the Core Audio session meter.
#ifndef __IAudioMeterInformation_INTERFACE_DEFINED__
struct IAudioMeterInformation : IUnknown {
    virtual HRESULT STDMETHODCALLTYPE GetPeakValue(float*)=0;
    virtual HRESULT STDMETHODCALLTYPE GetMeteringChannelCount(UINT*)=0;
    virtual HRESULT STDMETHODCALLTYPE GetChannelsPeakValues(UINT,float*)=0;
    virtual HRESULT STDMETHODCALLTYPE QueryHardwareSupport(DWORD*)=0;
};
__CRT_UUID_DECL(IAudioMeterInformation,0xc02216f6,0x8c67,0x4b5b,0x9d,0x00,0xd0,0x08,0xe7,0x3e,0x00,0x64)
#endif

using Microsoft::WRL::ComPtr;
using std::max;
using std::wstring;
using Clock = ULONGLONG;

static int category(DWORD pid) {
    if(!pid) return 0;
    HANDLE p = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION,FALSE,pid);
    if(!p) return 0;
    wchar_t path[2048];
    DWORD len = ARRAYSIZE(path);
    bool ok = QueryFullProcessImageNameW(p,0,path,&len);
    CloseHandle(p);
    if(!ok) return 0;
    wstring name(path,len);
    name.erase(0,name.find_last_of(L'\\')+1);
    for(auto &c:name) c=towlower(c);
    if(name.size()<5||name.substr(name.size()-4)!=L".exe") return 0;
    const wstring player=L",cloudmusic,cloudmusicwebhelper,qqmusic,qqmusicclient,qqmusicweb,spotify,applemusic,itunes,music,kugou,kuwo,kwmusic,qishui,qishuimusic,musicbee,foobar2000,aimp,wmplayer,microsoft.media.player,zunemusic,tidal,";
    const wstring web=L",chrome,msedge,firefox,brave,opera,vivaldi,arc,iexplore,360se,360chrome,360chromex,qqbrowser,sogouexplorer,2345explorer,liebao,maxthon,ucbrowser,quark,huaweibrowser,whale,thorium,chromium,waterfox,librewolf,zen,";
    name=L","+name.substr(0,name.size()-4)+L",";
    return player.find(name)!=wstring::npos?1:(web.find(name)!=wstring::npos?2:0);
}

struct Meter {
    ComPtr<IAudioMeterInformation> level;
    int type;
};

struct Frame {
    int kind=0;
    double peak=0, bass=0, mid=0, hi=0;
};

struct Output {
    ComPtr<IMMDevice> device;
    ComPtr<IAudioClient> client;
    ComPtr<IAudioCaptureClient> reader;
    std::vector<Meter> meters;
    int channels=0, bits=0;
    bool floating=false,accessible=false;
    double low=0, wide=0, a=0, b=0;
    Clock retry=0, heard=0;

    void refresh() {
        meters.clear();
        accessible=false;
        ComPtr<IAudioSessionManager2> manager;
        ComPtr<IAudioSessionEnumerator> sessions;
        if(FAILED(device->Activate(__uuidof(IAudioSessionManager2),CLSCTX_ALL,nullptr,(void**)manager.GetAddressOf()))
            ||FAILED(manager->GetSessionEnumerator(&sessions))) return;
        int n=0;
        if(FAILED(sessions->GetCount(&n))) return;
        accessible=true;
        for(int i=0;i<n;i++) {
            ComPtr<IAudioSessionControl> ctrl;
            ComPtr<IAudioSessionControl2> info;
            Meter m;
            DWORD pid=0;
            if(FAILED(sessions->GetSession(i,&ctrl))||FAILED(ctrl.As(&info))
                ||FAILED(info->GetProcessId(&pid))||FAILED(ctrl.As(&m.level))) continue;
            m.type=category(pid);
            meters.push_back(m);
        }
    }

    void close() {
        if(client) client->Stop();
        reader.Reset(); client.Reset();
        low=wide=0;
    }
    ~Output(){close();}

    bool open() {
        WAVEFORMATEX *fmt=nullptr;
        if(FAILED(device->Activate(__uuidof(IAudioClient),CLSCTX_ALL,nullptr,(void**)client.GetAddressOf()))
            ||FAILED(client->GetMixFormat(&fmt))) return false;
        DWORD tag=fmt->wFormatTag;
        if(tag==WAVE_FORMAT_EXTENSIBLE && fmt->cbSize>=22)
            tag=reinterpret_cast<WAVEFORMATEXTENSIBLE*>(fmt)->SubFormat.Data1;
        channels=fmt->nChannels; bits=fmt->wBitsPerSample;
        floating=tag==WAVE_FORMAT_IEEE_FLOAT;
        bool known=channels>0 && fmt->nSamplesPerSec>0 && bits*channels==8*fmt->nBlockAlign &&
            ((floating&&bits==32)||(tag==WAVE_FORMAT_PCM&&(bits==16||bits==32)));
        if(known) {
            a=1-exp(-6.2831853*165/fmt->nSamplesPerSec);
            b=1-exp(-6.2831853*2300/fmt->nSamplesPerSec);
        }
        bool start=known && SUCCEEDED(client->Initialize(AUDCLNT_SHAREMODE_SHARED,AUDCLNT_STREAMFLAGS_LOOPBACK,1500000,0,fmt,nullptr));
        CoTaskMemFree(fmt);
        return start && SUCCEEDED(client->GetService(IID_PPV_ARGS(&reader))) && SUCCEEDED(client->Start());
    }

    bool bands(Frame &out) {
        UINT32 n=0,count=0;
        for(int i=0;i<64;i++) {
            if(FAILED(reader->GetNextPacketSize(&n))) return false;
            if(!n) break;
            BYTE* raw=nullptr;
            DWORD flags=0;
            if(FAILED(reader->GetBuffer(&raw,&n,&flags,nullptr,nullptr))) return false;
            if(raw && !(flags&AUDCLNT_BUFFERFLAGS_SILENT)) {
                for(UINT32 j=0;j<n;j++) {
                    auto sample=[&](UINT32 c)->double{
                        if(floating) return reinterpret_cast<const float*>(raw)[c];
                        if(bits==16) return reinterpret_cast<const INT16*>(raw)[c]/32768.;
                        return reinterpret_cast<const INT32*>(raw)[c]/2147483648.;
                    };
                    double x=sample(j*channels);
                    if(channels>1) x=(x+sample(j*channels+1))*.5;
                    low+=a*(x-low); wide+=b*(x-wide);
                    out.bass+=low*low; out.mid+=(wide-low)*(wide-low); out.hi+=(x-wide)*(x-wide);
                }
                count+=n;
            }
            if(FAILED(reader->ReleaseBuffer(n))) return false;
        }
        if(count) {
            out.bass=sqrt(out.bass/count); out.mid=sqrt(out.mid/count); out.hi=sqrt(out.hi/count);
        }
        return true;
    }

    Frame poll(Clock now,int sources) {
        Frame f;
        float top=0;
        for(auto &m:meters) {
            float level=0;
            if(FAILED(m.level->GetPeakValue(&level))) continue;
            top=max(top,level);
            if((sources&m.type)&&level>f.peak) {f.kind=m.type; f.peak=level;}
        }
        bool keep=heard && now-heard<1500;
        bool audible=f.peak>=(keep?.015:.03) && f.peak>=top*(keep?.28:.50);
        if(audible) heard=now;
        else if(!keep) {if(client) close();return {};}
        if(!reader && now>=retry && !open()) {close();retry=now+5000;}
        // Devices that refuse loopback still provide a per-application peak envelope.
        if(reader && !bands(f)) {close(); retry=now+3000;}
        if(!audible) return {};
        if(!reader) f.mid=f.peak;
        return f;
    }
};

static int monitor(int sources) {
    ComPtr<IMMDeviceEnumerator> sys;
    if(FAILED(CoCreateInstance(__uuidof(MMDeviceEnumerator),nullptr,CLSCTX_ALL,IID_PPV_ARGS(&sys)))) return 3;
    std::map<wstring,Output> outputs;
    Clock refresh=0, report=0;
    HANDLE parent=GetStdHandle(STD_INPUT_HANDLE);
    for(;;) {
        DWORD available=0;
        if(!PeekNamedPipe(parent,nullptr,0,nullptr,&available,nullptr)||available) return 0;
        Clock now=GetTickCount64();
        if(now>=refresh) {
            ComPtr<IMMDeviceCollection> devices;
            std::map<wstring,bool> found;
            UINT n=0;
            if(SUCCEEDED(sys->EnumAudioEndpoints(eRender,DEVICE_STATE_ACTIVE,&devices))) devices->GetCount(&n);
            for(UINT i=0;i<n;i++) {
                ComPtr<IMMDevice> d;
                LPWSTR id=nullptr;
                if(FAILED(devices->Item(i,&d))||FAILED(d->GetId(&id))) continue;
                auto &out=outputs[id];
                found[id]=true; CoTaskMemFree(id);
                out.device=d; out.refresh();
            }
            for(auto it=outputs.begin();it!=outputs.end();)
                if(!found.count(it->first)) it=outputs.erase(it); else ++it;
            refresh=now+1800;
        }
        Frame loud;
        bool active=false, possible=false,accessible=false;
        for(auto &item:outputs) {
            auto &out=item.second;
            accessible|=out.accessible;
            Frame f=out.poll(now,sources);
            if(f.peak>loud.peak) loud=f;
            active|=bool(out.reader);
            for(auto &m:out.meters) if(m.type&sources) possible=true;
        }
        if(loud.kind||now>=report) {
            if(printf("%llu %d %.6f %.6f %.6f %.6f\n",now,outputs.empty()?-1:accessible?loud.kind:-3,loud.peak,loud.bass,loud.mid,loud.hi)<0||fflush(stdout)) return 0;
            report=now+(loud.kind?0:300);
        }
        Sleep(active||loud.kind?24:(possible?64:250));
    }
}
int main(int argc,char**argv) {
    if(argc!=2 || argv[1][0]<'1'||argv[1][0]>'3'||argv[1][1]) return 1;
    if(FAILED(CoInitializeEx(nullptr,COINIT_MULTITHREADED))) return 2;
    int status=monitor(argv[1][0]-'0');
    CoUninitialize();
    return status;
}
