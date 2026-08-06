import React from "react";
import { ImageBackground } from "react-native";

const SeparateImagebackground = ({ children, style, resizeMode = "cover" }) => {
  return (
    <ImageBackground
      source={require("../../assets/backgroundimg.png")}
      style={[{ flex: 1 }, style]}   // merge default + custom
      resizeMode={resizeMode}
    >
      {children}
    </ImageBackground>
  );
};

export default SeparateImagebackground;
