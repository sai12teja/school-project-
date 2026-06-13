import { v2 as cloudinary } from "cloudinary";
import { env } from "../config";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export const uploadFile = async (
  filePath: string,
  folder: string,
  resourceType: "image" | "raw" | "video" | "auto" = "auto"
) => {
  return cloudinary.uploader.upload(filePath, { folder, resource_type: resourceType });
};

export const deleteFile = (publicId: string) => cloudinary.uploader.destroy(publicId);

export default cloudinary;
