#include <metal_stdlib>
using namespace metal;

constant float pi = M_PI_F;
constant float3 paper = float3(.89,.875,.83);
constant float3 signal = float3(.91,.026,.009);
constant float3 ink = float3(.012,.013,.015);
constant float3 steel = float3(.34,.345,.35);
constant float3 keyLight = float3(-.48,.68,.56);
constant float cuts[] = {0.,3.25,5.75,9.25,12.5,16.5,20.};
constexpr sampler linearClamp(coord::normalized, address::clamp_to_edge, filter::linear);
typedef texture2d<float> Image;

float ease(float a,float b,float x) { return smoothstep(a,b,x); }
float pulse(float x) { return exp(-x*x); }
float hash(float2 p) {
    float3 q=fract(p.xyx*float3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float2 rotate(float2 p,float a) { float c=cos(a),s=sin(a); return float2(c*p.x-s*p.y,s*p.x+c*p.y); }
float box(float3 p,float3 h,float r) {
    float3 d=abs(p)-h+r;
    return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;
}
float cylinder(float3 p,float r,float h,float edge) {
    float2 d=abs(float2(length(p.xy),p.z))-float2(r,h)+edge;
    return length(max(d,0.))+min(max(d.x,d.y),0.)-edge;
}
float slot(float3 p,float r,float line,float h,float edge) {
    p.x-=clamp(p.x,-line,line);
    return cylinder(p,r,h,edge);
}
float2 join(float2 hit,float d,float material) { return d<hit.x?float2(d,material):hit; }
float mask(Image atlas, int id,float2 uv) {
    if(any(abs(uv-.5)>.5)) return 0.;
    uv.y=(id+uv.y)*256./atlas.get_height();
    return atlas.sample(linearClamp,uv).r;
}
struct Shot {
    int id;
    float t, travel, move, lever;
    float3 head;
};
Shot shotAt(float time) {
    int i=0;
    while (i<5 && time>=cuts[i+1]) i++;
    float t=time-cuts[i], u=t/(cuts[i+1]-cuts[i]);
    float z=saturate((t-1.53)/.56);
    float lever=ease(0.,1.,z)+.031*sin(17.*z)*pulse((z-.86)*6.);
    return {i,t,u,ease(0.,1.,u),lever,
            3.*smoothstep(float3(.36,.45,.54),float3(2.03,2.12,2.21),float3(t))};
}

// The waveform is a bank of individually machined vanes on a common shaft.
float2 waveform(float3 p,Shot s) {
    float pitch=.118;
    float k=clamp(round(p.x/pitch),-18.,18.);
    float a=k*.12-s.t*2.25;
    float h=.35+(.56+.34*cos(2.6*a)+.18*cos(5.8*a))*(1.1+.51*cos(k*.31-s.t*3.))+.08*cos(23.*k);
    float3 q=p;
    q.x-=k*pitch;
    q.yz=rotate(q.yz,.28*sin(.34*k-s.t*2.2));
    float2 hit=float2(max(length(p.yz)-.18,abs(p.x)-2.21),3);
    hit=join(hit,box(q,float3(.047,h,.404),.041),abs(k)<=1?2:1);
    // Limit the step across cell boundaries where neighbouring fins can be taller.
    hit.x=min(hit.x,max(.092,box(p,float3(2.23,2.33,1.17),0.)));
    return hit;
}

// Recessed monitor with a brushed centre, turned grooves and a graduated rim.
float2 dial(float3 p,Shot s) {
    float r=length(p.xy);
    float2 hit=float2(p.z+1.,4);
    hit=join(hit,cylinder(p,2.06,.48,.105),5);
    hit=join(hit,cylinder(p-float3(0,0,.47),1.93,.055,.032),3);
    hit=join(hit,cylinder(p-float3(0,0,.5),1.902,.085,.045),4);
    hit=join(hit,cylinder(p-float3(0,0,.55),1.468,.108,.038),5);
    hit=join(hit,cylinder(p-float3(0,0,.62),1.385,.087,.03),4);
    float d=length(float2(r-1.419,p.z-.665))-.017;
    hit=join(hit,d,6);
    hit=join(hit,cylinder(p-float3(0,0,.67),.917,.151,.055),5);
    hit=join(hit,cylinder(p-float3(0,0,.81),.84,.042,.018),4);
    hit=join(hit,cylinder(p-float3(0,0,.85),.34,.042,.027),3);
    hit=join(hit,cylinder(p-float3(0,0,.89),.305,.09,.045),2);
    float2 bolt=abs(p.xy)-1.136;
    hit=join(hit,cylinder(float3(bolt,p.z-.592),.054,.016,.006),3);
    return hit;
}

// Each letter has a front leaf rotating around its centre pin, and two stationary halves.
float2 calendar(float3 p,Shot s) {
    float2 hit=float2(p.z+1.28,4);
    hit=join(hit,box(p-float3(0,0,-.43),float3(2.05,1.29,.32),.155),5);
    hit=join(hit,box(p-float3(0,0,-.27),float3(1.95,1.13,.22),.095),4);
    int i=clamp(int(round(p.x/1.21))+1,0,2);
    p.x-=(i-1)*1.21;
    float3 q=p;
    q.y=abs(q.y)-.469;
    hit=join(hit,box(q,float3(.584,.453,.045),.036),10+i);
    q=p;
    q.z-=.104;
    q.yz=rotate(q.yz,-pi*fract(s.head[i]));
    q.y-=.469;
    hit=join(hit,box(q,float3(.584,.456,.027),.022),13+i);
    q=float3(abs(p.x)-.536,p.y,p.z-.107);
    hit=join(hit,box(q,float3(.044,.103,.045),.013),3);
    return hit;
}

float2 switchboard(float3 p,Shot s) {
    float2 hit=float2(p.z+.44,1);
    hit=join(hit,slot(p-float3(0,0,-.19),1.04,.99,.28,.145),3);
    hit=join(hit,slot(p-float3(0,0,-.12),.998,.99,.251,.123),1);
    hit=join(hit,slot(p-float3(0,0,.067),.832,.99,.112,.049),4);
    hit=join(hit,slot(p-float3(0,0,.147),.772,.99,.046,.02),7);
    p.x-=(s.lever*2.-1.)*.98;
    hit=join(hit,cylinder(p-float3(0,0,.294),.765,.115,.068),4);
    hit=join(hit,cylinder(p-float3(0,0,.536),.736,.226,.052),3);
    hit=join(hit,cylinder(p-float3(0,0,.72),.686,.079,.055),1);
    return join(hit,box(p-float3(0,0,.800),float3(.088,.088,.006),.004),2);
}

// The printed strip bends over the feed roller and falls away from the platen.
float feed(Shot s) { return -.76+3.91*(1.-pow(1.-ease(.04,2.72,s.t),1.45)); }
float2 printer(float3 p,Shot s) {
    float2 hit=float2(p.z+1.3,4);
    hit=join(hit,box(p-float3(0,0,-.56),float3(1.97,2.54,.5),.19),5);
    hit=join(hit,box(p-float3(0,1.8,.032),float3(1.85,.54,.18),.1),4);
    hit=join(hit,box(p-float3(0,1.375,.201),float3(1.65,.093,.074),.048),3);
    hit=join(hit,box(p-float3(0,1.31,.292),float3(1.48,.033,.022),.016),4);
    hit=join(hit,cylinder(p-float3(-1.413,1.822,.223),.052,.025,.012),6);
    float y=1.312-p.y;
    float curl=.26+.25*pulse((y-1.24)*1.28)-.22*pulse((y-2.9)*1.72)+.085*sin(y*2.7+s.t*6.)*exp(-s.t)*y;
    float tear=.036*abs(fract(p.x*19.)-.5);
    float d=max(max(y-feed(s)+tear,-y),max(abs(p.x)-1.381,abs(p.z-curl)-.017));
    return join(hit,d*.77,8);
}

// A continuous helical stack. The last shot folds the voice back into the opening.
float2 coil(float3 p,Shot s) {
    float i=clamp(round(p.y/.081),-25.,25.);
    float3 q=p;
    q.y-=i*.081;
    q.xz=rotate(q.xz,i*.101+s.t*1.06+.27*sin(s.t*2.05+i*.172));
    float2 hit=float2(box(q,float3(1.54,.033,.556),.03),2);
    hit.x=min(hit.x,max(.056,max(abs(p.y)-2.2,length(p.xz)-1.75)));
    return hit;
}

float2 geometry(float3 p,Shot s) {
    switch(s.id) {
        case 0: return waveform(p,s);
        case 1: return dial(p,s);
        case 2: return calendar(p,s);
        case 3: return switchboard(p,s);
        case 4: return printer(p,s);
        default:return coil(p,s);
    }
}

float3 normalAt(float3 p,Shot s) {
    float2 e=float2(.0015,-.0015);
    return normalize(e.xyy*geometry(p+e.xyy,s).x+e.yyx*geometry(p+e.yyx,s).x+
                     e.yxy*geometry(p+e.yxy,s).x+e.xxx*geometry(p+e.xxx,s).x);
}

float occlusion(float3 p,float3 n,Shot s) {
    float a=0., h=.034;
    for(int i=0;i<4;i++) {
        a+=saturate(1.-geometry(p+n*h,s).x/h);
        h*=2.6;
    }
    return exp(-a*((s.id==0 || s.id==5)?.26:.57));
}
float softShadow(float3 p,Shot s) {
    float d=.032, shade=1.;
    for(int i=0;i<14;i++) {
        float f=geometry(p+d*keyLight,s).x;
        shade=min(shade,3.7*f/d);
        d+=max(.016,f);
        if (d>2.6 || shade<.02) break;
    }
    return .24+.76*saturate(shade);
}
float3 studio(float3 r,float blur) {
    float3 c=float3(.026)+.15*max(0.,r.y);
    float a=abs(dot(r,normalize(float3(-.35,.78,.43)))-1.);
    float b=abs(r.x-.63+.25*r.z);
    float d=abs(r.y+.52-.16*r.x);
    c+=float3(1.,.964,.88)*3.5*(1.-smoothstep(.04,.045+blur,a));
    c+=float3(.82,.92,1.)*2.3*(1.-smoothstep(.04,.046+blur,b));
    c+=float3(1.45)*(1.-smoothstep(.051,.057+blur,d));
    c+=float3(1.2)*pow(max(0.,-r.z),7.);
    return c;
}
float3 shade(float3 p,float3 ray,float mat,Shot s,Image atlas) {
    float3 n=normalAt(p,s);
    float ao=occlusion(p,n,s), shadow=softShadow(p+n*.009,s);
    float3 base=paper;
    float metal=0.,rough=.55,coat=.055;
    float3 glow=0.;
    float radius=length(p.xy);
    float angle=atan2(p.x,p.y);
    if (mat==2) {
        base=signal; coat=.17; rough=.21;
        if(s.id==0 || s.id==5) {
            glow=signal*(.043+.04*n.z);
            coat=.11;
        }
        if(s.id==3) coat=0.;
        if(s.id==1) coat=.065;
    }
    if (mat==3) {
        base=steel; metal=.82; rough=.29;
        if(s.id==3 && p.z>.35 && abs(n.z)<.91) {
            float k=atan2(p.y,p.x-(s.lever*2.-1.)*.98)*132.;
            base*=.8+.2*cos(k);
            n.xy=rotate(n.xy,.11*sin(k));
        }
    }
    if (mat==4) {base=ink;rough=.62;coat=.032;
        if(p.z<-.96) coat=.007;
    }
    if (mat==5) {
        base=float3(.076,.078,.082);metal=.53;rough=.47;
        if(s.id==4 && p.y>1.56 && p.y<2.08 && abs(p.x)<.77) {
            float fin=abs(fract(p.x*18.+.5)-.5);
            base*=.18+.82*smoothstep(.22,.31,fin);
            metal*=smoothstep(.14,.31,fin);
        }
    }
    if(mat==6 && s.id==4) {base=signal;glow=signal*(.45+.36*cos(12.*s.t)*step(s.t,2.55));}
    if (mat==6 && s.id==1) {
        float sweep=ease(.03,1.68,s.t)*4.33;
        float arc=fract((angle+2.32)/(2.*pi))*2.*pi;
        base=ink;
        glow=signal*(.14+1.05*(1.-smoothstep(sweep-.02,sweep+.02,arc))+3.*pulse((arc-sweep)*26.));
    }
    if(s.id==1 && mat==3 && radius>1.45) {
        float2 bolt=abs(p.xy)-1.136;
        if(abs(bolt.x+bolt.y)<.011 && length(bolt)<.039) base=ink;
    }
    if (s.id==1) {
        float ticks=angle*60./pi;
        float notch=1.-smoothstep(.042,.113,abs(ticks-round(ticks)));
        float major=1.-step(.5,abs(round(ticks)-round(ticks/5.)*5.));
        if(radius>1.737-.119*major && radius<1.826) {
            base=mix(base,paper,notch);
            metal=0.;
        }
        if (radius>.38 && radius<1.37) {
            float frequency=radius<.91?218.:108.;
            float ripple=sin(radius*frequency)*.132;
            n=normalize(n+float3(p.xy/radius*ripple,0.));
            base*=1.+ripple;
        }
        if(radius<.307) glow+=signal*(.12+.34*pulse((s.t-.33)*6.));
        glow+=signal*.2*pulse((radius-1.42)*9.)*ease(0.,1.,s.t);
    }
    if(mat==7) {
        base=mix(ink,signal,s.lever); rough=.42;
        float icon=abs(p.x+.99)<.041 && abs(p.y)<.26?1.:0.;
        if(p.x>0.) icon=1.-smoothstep(.032,.039,abs(length(p.xy-float2(.99,0))-.24));
        base=mix(base,paper,.9*icon);
    }
    if(mat>=10.) {
        int col=int(mat-10.)%3;
        float h=s.head[col], a=fract(h);
        bool leaf=mat>=13.;
        bool next=leaf?a>.5:p.y>0.;
        int day=min(3,int(floor(h))+(next?1:0));
        const int letters[]={15,16,17,18,19,20,18,21,22,23,24,22};
        float2 q=float2(p.x-(col-1)*1.21,p.y);
        if(leaf) q.y=rotate(float2(p.y,p.z-.104),-pi*a).x*(next?-1.:1.);
        int glyph=letters[day*3+col];
        float letter=mask(atlas,glyph,float2(q.x/(glyph==17?.305:.9),-q.y/1.22)+.5);
        base=mix(day==3?signal:float3(.046,.046,.049),paper,letter);
        coat=.027;
        if(leaf && !next) base*=1.-.42*sin(a*pi);
    }
    if(mat==8) {
        float2 u=float2(p.x/2.762+.5,(feed(s)-1.312+p.y)/3.13);
        float logo=mask(atlas,25,(float2(u.x,1.-u.y)-float2(.098,.112))/float2(.666,.055));
        float name=mask(atlas,26,(float2(u.x,1.-u.y)-float2(.095,.369))/float2(.545,.078));
        float date=mask(atlas,4,(float2(u.x,1.-u.y)-float2(.088,.485))/float2(.824,.168));
        float hairline=0.;
        if(u.x>.094 && u.x<.91) hairline=step(min(abs(u.y-.741),abs(u.y-.257)),.0023);
        base=mix(float3(.97,.952,.877),float3(.014),max(max(name,logo),hairline));
        float bar=round(u.x*60.);
        float wave=(.012+.058*hash(float2(bar,33)))*smoothstep(0.,.12,u.x-.08)*smoothstep(0.,.12,.92-u.x);
        float envelope=step(abs(u.y-.137),wave)*step(abs(u.x*60.-bar),.32);
        base=mix(base,signal,max(date,envelope));
        if(u.x>.845 && u.x<.904 && u.y>.831 && u.y<.886)base=signal;
        base*=.95+.085*hash(floor(float2(p.x,p.y-feed(s))*450.));
        rough=1.;coat=.01;
    }
    if(s.id==3 && mat==1 && p.z>.77) {
        float r=length(p.xy-float2((s.lever*2.-1.)*.98,0.));
        base*=.972+.028*sin(r*497.);
    }
    float ndl=saturate(dot(n,keyLight));
    float3 irradiance=float3(.29,.304,.33)+.27*n.y+.15*n.z+float3(1.2,1.12,1.02)*ndl*shadow;
    float fresnel=pow(1.-saturate(dot(n,-ray)),4.);
    float3 reflection=studio(reflect(ray,n),rough*rough*.56);
    if(mat==2) reflection*=float3(1.,.55,.42);
    if(s.id==0 && mat==1) irradiance+=.5*max(n.z,0.)+.23;
    float3 color=base*irradiance*(1.-metal*.87);
    color+=reflection*(metal*base+(coat+.36*fresnel)*(1.-.65*rough));
    color*=ao;
    if(mat==1 || mat==8) color+=.035*paper*ao;
#ifdef SHOWREEL
    // Graphite vanes pick up a moving red reflection from the centre blades.
    float3 r=reflect(ray,n);
    float rim=pow(1.-saturate(dot(n,-ray)),2.3);
    if (mat==1) {
        float strip=pulse((r.x-.24*r.z+.38)*7.)+.41*pulse((r.y-.6)*15.);
        float redBounce=exp(-3.1*abs(p.x))*saturate(-n.x*sign(p.x));
        return ao*(float3(.016,.018,.024)*irradiance+.12*reflection+
                   float3(.33,.38,.46)*strip+signal*redBounce*.96+.043*rim);
    }
    if (mat==2) {
        float glint=pulse((r.x+.42*r.y+.36)*16.);
        return color*float3(1.04,.61,.58)+signal*(.055+.22*rim)+float3(.48,.19,.145)*glint*ao;
    }
#endif
    return color+glow;
}

struct Camera { float3 view; float roll, scale, x, y; };
Camera camera(Shot s) {
    float u=s.move, t=s.travel;
    float rush=ease(2.04,2.95,s.t);
    float reveal=ease(.29,.91,s.t);
    float paperZoom=ease(2.78,3.76,s.t);
    switch(s.id) {
        case 0: return {float3(.59-.36*t,.47-.24*u,1),-.31+.22*t-.44*rush,
                        2.67-.13*t-1.92*rush,1.006-.03*t-.93*rush,0.};
        case 1: return {float3(-.43+.35*u,.23+.1*t,1),-.7+.57*reveal+.28*t,
                        .89+1.6*reveal-.3*t,.08+1.08*reveal,.03};
        case 2: return {float3(-.28+.26*u,.19-.1*t,1),.05-.054*u,
                        1.39+1.33*reveal-.12*t,.922*reveal,.03};
        case 3:
            if(s.t>=1.5) return {float3(-.47+.6*t,.91-.38*u,1),.61-.32*t,
                                  .93+.47*u,.69-.89*s.lever,-.12-.13*s.lever};
            return {float3(.35-.42*t,.63-.16*u,1),.56-.28*t,2.63-.14*u,.84,-.02};
        case 4: return {float3(.27-.15*t,-.29+.21*u,1),-.118+.082*u+.16*paperZoom,
                        2.52+.26*t-1.89*paperZoom,.89-.89*paperZoom,-.05+.48*paperZoom};
        default:return {float3(-.27+.4*t,.32-.2*u,1),-.39+.17*t,2.85-.16*t,1.01,.015};
    }
}
float4 photograph(float2 uv,Shot s,Image atlas) {
    Camera cam=camera(s);
    float3 eye=normalize(cam.view);
    float3 right=normalize(cross(float3(0,1,0),eye)), up=cross(eye,right);
    float2 q=rotate(uv-float2(cam.x,cam.y),-cam.roll);
    float3 ro=eye*10.;
    float3 rd=normalize((q.x*right+q.y*up)*cam.scale-ro);
    float d=6.8, mat=-1.;
    for(int i=0;i<132;i++) {
        float2 hit=geometry(ro+rd*d,s);
        if(hit.x<.0018) {mat=hit.y;break;}
        d+=hit.x*.94;
        if(d>15.)break;
    }
#ifdef SHOWREEL
    float3 bg=float3(.0016,.0017,.0021)+float3(.021,.0015,.001)*exp(-2.9*dot(q,q));
#else
    bool white=s.id==0 || s.id==3 || s.id==5;
    float3 bg=white?paper*(.985+.115*uv.y-.105*uv.x):float3(.005,.0055,.007);
#endif
    float3 color=bg;
    float blur=0.;
    if(mat>=0.) {
        float3 pos=ro+rd*d;
        color=shade(pos,rd,mat,s,atlas);
        float focus=s.id==1?.77:s.id==4?.39:s.id==3?.47:s.id==0?.45:0.;
        float aperture=s.id==0?.006:s.id==1?.008:s.id==5?.002:.0017;
        blur=min(.022,abs(dot(eye,pos)-focus)*aperture);
        if(s.id==1 || s.id==2 || s.id==4 || s.id==3) {
            float fade=smoothstep(-.54,.15,uv.x);
            if(cam.scale<2.3) fade=mix(1.,fade,ease(1.7,2.3,cam.scale));
            color=mix(bg,color,fade);
        }
    }
    return float4(color,blur);
}

kernel void trace(texture2d<half,access::write> canvas [[texture(0)]], Image atlas [[texture(1)]],
                  constant float& time [[buffer(0)]], uint2 p [[thread_position_in_grid]]) {
    float2 size=float2(canvas.get_width(),canvas.get_height());
    float2 uv=(float2(p)+.5-.5*size)*float2(2.,-2.)/size.y;
    Shot s=shotAt(time);
    // A rotated grid samples both the lens and a short shutter interval.
    float4 c=0.;
    const float2 offsets[]={float2(.125,-.375),float2(-.375,-.125),float2(.375,.125),float2(-.125,.375)};
    for(int j=0;j<4;j++) {
        float dt=(float(j)-1.5)/480.;
        Shot sub=shotAt(clamp(time+dt,cuts[s.id],cuts[s.id+1]-.0001));
        if(sub.id==3 && (sub.t>=1.5)!=(s.t>=1.5)) sub=s;
        c+=photograph(uv+offsets[j]*2./size.y,sub,atlas)*.25;
    }
    canvas.write(half4(c),p);
}

float type(Image atlas,constant float *ratios,int id,float2 p,float x,float y,float w,float t) {
    float h=w/ratios[id];
    float reveal=1.-pow(1.-saturate(t/.48),4.);
    if(p.y<y || p.y>y+h || reveal<=0.)return 0.;
    return mask(atlas,id,float2((p.x-x)/w,(p.y-y)/h-1.+reveal));
}
float3 titles(float3 col,float2 p,Shot s,Image atlas,constant float *ratios) {
    bool light=s.id==0 || s.id==3 || s.id==5;
    float3 text=light?ink:paper;
    float3 red=float3(.938,.17,.102);
    const int first[]={0,2,3,5,7,8}, last[]={1,-1,4,6,-1,9}, tag[]={10,10,10,11,12,13};
    const float w1[]={1.45,1.39,1.27,1.37,1.31,1.26}, w2[]={1.28,0.,1.42,1.15,0.,1.61};
    float x=-1.57,y=s.id==1 || s.id==4?-.139:-.284;
    float t=s.t+(s.id==0?.38:0.);
    if(s.id==1 || s.id==2) t-=.69;
    float alpha=1.;
    if(s.id==0) alpha=1.-ease(2.03,2.29,s.t);
    if(s.id==3 && s.t>=1.5) return col;
    if(s.id==4) alpha=1.-ease(2.76,3.1,s.t);
    if(t<-.1 || alpha<=0.)return col;
    float3 bg=col;
    float a=type(atlas,ratios,first[s.id],p,x,y,w1[s.id],t);
    float b=last[s.id]<0?0.:type(atlas,ratios,last[s.id],p,x,y+w1[s.id]/ratios[first[s.id]]+.055,w2[s.id],t-.12);
    col=mix(col,text,a);
    col=mix(col,s.id==0||s.id==5?red:text,b);
    float labelY=y-.195;
    float label=type(atlas,ratios,tag[s.id],p,x+.137,labelY,(s.id==5?.082:.068)*ratios[tag[s.id]],t+.2);
    col=mix(col,text,label);
    if(s.id==5 && abs(p.x-x-.043)<.04 && abs(p.y-labelY-.041)<.04)col=red;
    if(s.id!=5) for(int i=0;i<5;i++) {
        float amp=.012+.04*(.5+.5*sin(i*1.55+s.t*14.))*(1.-ease(1.,1.78,s.t));
        if(abs(p.x-x-i*.022)<.007 && abs(p.y-labelY-.033)<amp) col=red;
    }
    if(s.id==5) col=mix(col,text,type(atlas,ratios,14,p,x,.565,1.18,t-.37));
    return mix(bg,col,alpha);
}

kernel void finish(texture2d<half> canvas [[texture(0)]],Image atlas [[texture(1)]],
                   texture2d<float,access::write> out [[texture(2)]],constant float& time [[buffer(0)]],
                   constant float *ratios [[buffer(1)]],uint2 p [[thread_position_in_grid]]) {
    float2 size=float2(out.get_width(),out.get_height());
    float2 q=(float2(p)+.5)/size;
    float2 uv=(q-.5)*2.*size/size.y;
    float4 original=float4(canvas.read(p));
    float3 rgb=original.rgb;
    float weights=1.;
    float radius=original.a*size.y;
    if(radius>.4) {
        for (int i=0;i<28;i++) {
            float theta=i*2.399963;
            float2 offset=float2(cos(theta),sin(theta))*sqrt((i+.5)/28.)*radius;
            float4 disk=float4(canvas.sample(linearClamp,q+offset/size));
            float w=smoothstep(-1.,1.,disk.a*size.y-length(offset));
            rgb+=disk.rgb*w; weights+=w;
        }
    }
    rgb/=weights;
    rgb=pow(max(float3(.0),rgb/(.865+.225*rgb)),float3(.52));
    rgb*=1.-.054*dot(uv,uv);
#ifndef SHOWREEL
    rgb=titles(rgb,uv,shotAt(time),atlas,ratios);
#endif
    float grain=hash(float2(p))-.5;
    out.write(float4(saturate(rgb+.021*grain),1.),p);
}
