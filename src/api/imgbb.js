// src/api/imgbb.js
import axios from "axios";
import { compressImage, IMAGE_PRESETS } from "@/utils/imageCompression";

const API_KEY = "d9696d0c8cbfc32d6c7095902c37958f";

// preset: "vehicle" (WebP 1280px) o "logo" (PNG 600px). Ver imageCompression.js
export const uploadImageToImgbb = async (file, preset = "vehicle") => {
  const formData = new FormData();
  formData.append("image", await compressImage(file, IMAGE_PRESETS[preset]));

  const res = await axios.post(`https://api.imgbb.com/1/upload?key=${API_KEY}`, formData);
  return res.data.data.url;
};
