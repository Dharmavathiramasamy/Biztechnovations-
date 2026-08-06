
import { StyleSheet } from "react-native";
import { RF } from "./responsiveFont";
const FontStyles = StyleSheet.create({
    // ---- FONT FAMILIES ----

    poppinsThin: {
        fontFamily: "Rubik-Light", // 100
    },

    poppinsExtraLight: {
        fontFamily: "Rubik-Light", // 200
    },

    poppinsLight: {
        fontFamily: "Rubik-Light", // 300
    },

    poppinsRegular: {
        fontFamily: "Rubik-Regular", // 400
    },

    poppinsMedium: {
        fontFamily: "Rubik-Medium", // 500
    },

    poppinsSemiBold: {
        fontFamily: "Rubik-SemiBold", // 600
    },

    poppinsBold: {
        fontFamily: "Rubik-Bold", // 700
    },

    poppinsExtraBold: {
        fontFamily: "Rubik-ExtraBold", // 800
    },

    poppinsBlack: {
        fontFamily: "Rubik-Black", // 900
    },

    // ---- FONT WEIGHTS ----
    weight400: { fontWeight: "400" },
    weight500: { fontWeight: "500" },
    weight600: { fontWeight: "600" },
    weight700: { fontWeight: "700" },

    // ---- FONT SIZES ----
    size9: { fontSize: 9 },
    size10: { fontSize: 10 },
    size11: { fontSize: 11 },
    size12: { fontSize: 12 },
    size13: { fontSize: 13 },
    size14: { fontSize: 14 },
    size15: { fontSize: 15 },
    size16: { fontSize: 16 },
    size17: { fontSize: 17 },
    size18: { fontSize: 18 },
    size20: { fontSize: 20 },
    size22: { fontSize: 22 },
    size24: { fontSize: 24 },

//       size10: { fontSize: RF(10) },
//   size11: { fontSize: RF(11) },
//   size12: { fontSize: RF(12) },
//   size13: { fontSize: RF(13) },
//   size14: { fontSize: RF(14) },
//   size15: { fontSize: RF(15) },
//   size16: { fontSize: RF(16) },
//   size17: { fontSize: RF(17) },
//   size18: { fontSize: RF(18) },
//   size20: { fontSize: RF(20) },
//   size22: { fontSize: RF(22) },
//   size24: { fontSize: RF(24) },

    // ---- COLORS ----
    coblack: { color: "#000" },
    cowhite: { color: "#FFF" },
    cogray: { color: "#989898ff" },
    coblue: { color: "#250588" },
    colightgray: { color: "#bbb" },
    codarkgray: { color: "#666" },
    colightgreen: { color: "#24bc99" },
    colightblue: { color: "#6072C7" },
    cored: { color: "#c0392b" },
    codark: { color: "#34495e" },
    copink: { color: '#b816b5ff' },
    codoubledarkgray:{ color:'#616161ff'},
    cogreencolor:{color:'green'},
    codarkblue:{color:' #2c3e50'},
    coyellow:{color:'#FFDF00'},
    

    // ---- BACKGROUNDCOLORS ----
    bgwhite: { backgroundColor: "#D9D9D9" },
    bglightblue: { backgroundColor: "#6072C7" },
    bgblack: { backgroundColor: "rgba(0,0,0,0.5)" },
    bgfullwhite: { backgroundColor: "#fff" },
    bglightgray: { background: "#ccc" },
    bgred: { backgroundColor: '#e22727ff' },
     bgblue: { backgroundColor: "#250588" },

});

export default FontStyles;
