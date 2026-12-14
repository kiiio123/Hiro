// Build the interlocking rings, faceted core and orbiting fragments.
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <stdexcept>
#include <vector>

namespace {
constexpr double pi = 3.14159265358979323846;
constexpr double tau = 2 * pi;

struct Point {
    double x, y, z;
    Point operator+(Point b) const { return {x + b.x, y + b.y, z + b.z}; }
    Point operator-(Point b) const { return {x - b.x, y - b.y, z - b.z}; }
    Point operator*(double k) const { return {x * k, y * k, z * k}; }
};

enum Material { Steel, Obsidian, Silver, Crimson, Violet, Ruby, Light, Opal, Edge };
struct Face {
    int joint;
    Material material;
    Point a, b, c, d;
};
std::vector<Face> faces;

Point polar(double r, double angle, double z) {
    return {r * cos(angle), r * sin(angle), z};
}

void bevelBand(int joint, double radius, double halfWidth, double halfDepth,
               double start, double end, int steps, Material front, Material rim, Material wall) {
    const double bevel = std::min(halfWidth * .43, halfDepth * .55);
    auto section = [=](double t) {
        double r = radius, w = halfWidth, h = halfDepth, b = bevel;
        return std::array<Point, 8>{
            polar(r-w+b,t,h), polar(r+w-b,t,h), polar(r+w,t,h-b), polar(r+w,t,-h+b),
            polar(r+w-b,t,-h), polar(r-w+b,t,-h), polar(r-w,t,-h+b), polar(r-w,t,h-b)
        };
    };
    const Material layers[] = {front, rim, wall, rim, front, rim, wall, rim};
    for (int i=0; i<steps; ++i) {
        const double step = (end-start) / steps;
        const auto u = section(start + i*step), v = section(start + (i+1)*step);
        for (int k=0; k<8; ++k) {
            int l=(k+1)%8;
            faces.push_back({joint,layers[k],u[k],u[l],v[l],v[k]});
        }
    }
    if (end-start < tau - 1e-4) {
        for (double t : {start,end}) {
            const auto v=section(t);
            faces.push_back({joint,rim,v[0],v[1],v[4],v[5]});
            faces.push_back({joint,wall,v[1],v[2],v[3],v[4]});
            faces.push_back({joint,wall,v[5],v[6],v[7],v[0]});
        }
    }
}

void arc(int joint, double r, double width, double z, double start, double end,
         int steps, Material material) {
    for (int i=0; i<steps; ++i) {
        double t = start + i*(end-start)/steps, a = start + (i+1)*(end-start)/steps;
        faces.push_back({joint, material, polar(r-width,t,z),polar(r+width,t,z),
                         polar(r+width,a,z),polar(r-width,a,z)});
    }
}

void mount(int joint, double radius, double angle, double width, double length, double z, Material m) {
    Point center = polar(radius,angle,z);
    Point u = polar(length,angle,0), v = polar(width,angle+pi/2,0);
    Point peak = center + Point{0,0,width*.85};
    Point base[] = {center+u,center+v,center-u,center-v};
    for (int i=0; i<4; ++i)
        faces.push_back({joint,m,base[i],base[(i+1)%4],peak,peak});
}

void gem(int joint, Point center, double w, double h, double turn, int sides) {
    auto at = [=](int i, double radius, double height, double twist) {
        const double a = i*tau/sides + twist;
        const double x=radius*w*cos(a), y=h*height;
        return center + Point{x*cos(turn)-y*sin(turn), x*sin(turn)+y*cos(turn), radius*w*sin(a)};
    };
    for (int i=0; i<sides; ++i) {
        const Point top=at(i,0,1,0), base=at(i,0,-1,0);
        const Point p=at(i,.77,.24,.08), q=at(i+1,.77,.24,.08);
        const Point a=at(i,1,.02,.42), b=at(i+1,1,.02,.42);
        const Point u=at(i,.72,-.26,.05), v=at(i+1,.72,-.26,.05);
        const Material bright=joint==3?Opal:Steel;
        const Material deep=joint==3?Ruby:Obsidian;
        faces.push_back({joint,i%3==0?deep:bright,top,p,q,q});
        faces.push_back({joint,deep,p,a,q,q});
        faces.push_back({joint,bright,q,a,b,b});
        faces.push_back({joint,deep,a,v,b,b});
        faces.push_back({joint,bright,a,u,v,v});
        faces.push_back({joint,i%3==1?bright:deep,u,base,v,v});
        if (joint==3) {
            auto edge = [&](Point s, Point e, Point other) {
                faces.push_back({3, Edge, s*1.007,e*1.007,(e*.978+other*.022)*1.007,s*1.007});
            };
            edge(top,p,q); edge(base,u,v); edge(a,p,q); edge(q,a,b);
        }
    }
}

void build() {
    for (int i=0; i<6; ++i) {
        double t=i*tau/6, end=t+tau/6;
        bevelBand(0,1,.047,.055,t+.009,end-.009,24,Steel,Silver,Obsidian);
        for (int s : {-1,1}) {
            arc(0,1.019,.003,.056*s,t+.011,end-.011,24,Crimson);
            arc(0,.980,.0025,.056*s,t+.011,end-.011,24,Violet);
        }
        for (int j=1; j<18; ++j) {
            double a=t+j*tau/108;
            arc(0,1,j%3==0?.017:.009,.0567,a-.0027,a+.0027,1,j%3==0?Silver:Crimson);
        }
        mount(0,1,t,.052,.12,.060,Silver);
        mount(0,1,t,.022,.076,.102,Violet);
    }
    for (int i=0; i<4; ++i) {
        double t=i*tau/4;
        bevelBand(1,.831,.039,.042,t+.018,t+tau/4-.018,32,Obsidian,Violet,Steel);
        arc(1,.831,.006,.044,t+.019,t+tau/4-.019,32,Silver);
        mount(1,.836,t,.038,.084,.044,Crimson);
    }
    bevelBand(2,.711,.019,.024,0,tau,112,Crimson,Silver,Steel);
    arc(2,.672,.003,0,0,tau,104,Light);
    for (int i=0;i<12;++i) mount(2,.711,tau*i/12,.012,.041,.026,Violet);
    gem(3,{0,0,0},.33,.66,0,7);
    for (int i=0; i<14; ++i) {
        double a=i*2.3999632;
        double h=.031+.059*std::pow(cos(3.71*i),4);
        gem(4, polar(1.16+.14*sin(i*8.31),a,.34*sin(7.8*i)),h*.32,h,a+.43,4);
    }
}

void write(std::ostream& stream) {
    for (const auto& f : faces) {
        stream.put(char(f.joint)); stream.put(char(f.material));
        for (const auto p : {f.a,f.b,f.c,f.d}) {
            for (double component : {p.x,p.y,p.z}) {
                if (std::abs(component) >= 2) throw std::overflow_error("Outside mesh bounds");
                auto value=static_cast<uint16_t>(std::lround(component*16384.0));
                stream.put(char(value & 255)); stream.put(char(value >> 8));
            }
        }
    }
}
}

int main(int argc, char** argv) {
    if (argc!=2) return 2;
    build();
    std::ofstream out(argv[1], std::ios::binary);
    write(out);
    return out.good()? 0 : 1;
}
