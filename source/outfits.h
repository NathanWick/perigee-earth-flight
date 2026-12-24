// Apparel follows the live gait, saddle, swim and free-flight joints. The
// same local axes work in the selector and on a nearby crew member.
namespace outfit {
struct Look {U skin,hair,streak,iris;bool mask;};
constexpr Look looks[]={
 {},{0xa75d40,0x411d2d,0xec6029,0xa4e956,false},
 {0x794538,0x182138,0x1f697c,0x94edeb,true},
 {0xd98b79,0x381957,0xf291fa,0x69faff,false},
 {0x91543e,0x292426,0x986242,0xe3ab48,false},
 {0xffc6a1,0x78204e,0xff90af,0x7ad9fa,false},
 {0xb6714e,0x232144,0x7caafc,0x73bfdb,false},
 {0xbd7451,0x412333,0xa34c30,0x73cdb8,false},
 {0xe6a48f,0x7888b2,0xf3f6ff,0xe64357,true},
 {0x764038,0x301c36,0xff5625,0xffb634,true},
 {0xab644a,0x153b43,0x52c497,0xfec952,false}
};
}
// The player's skin choice travels as sixteenths added to the style number,
// so older visitors still read the style. No choice means light skin, or the
// tone an outfit was drawn with.
constexpr U skinTones[]={0xf8d6c4,0xf2bda2,0xd9a077,0xb97f55,0x8a5238,0x5f3a29};
U skinTone(int style,float code){
 int k=int((code-int(code))*16+.5f);
 if(style==11&&wornSkin&&(wornMask||k<1||k>6))return wornSkin;
 if(k>=1&&k<=6)return skinTones[k-1];
 return style>0&&style<11?outfit::looks[style].skin:skinTones[1];
}
