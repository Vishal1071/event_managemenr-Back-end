import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API_KEY,
    api_secret: process.env.CLOUD_API_SECRET,
});

const TRANSIENT_CODES = new Set([
    "ETIMEDOUT",
    "ECONNRESET",
    "ECONNREFUSED",
    "ENETUNREACH",
    "EHOSTUNREACH",
    "EAI_AGAIN",
    "ESOCKETTIMEDOUT",
]);

const isTransientNetworkError = (err) => {
    if (!err) return false;
    if (typeof err.http_code === "number" && err.http_code >= 400 && err.http_code < 500) {
        return false;
    }
    if (TRANSIENT_CODES.has(err.code)) return true;
    if (err.name === "AggregateError" && Array.isArray(err.errors)) {
        return err.errors.some((e) => TRANSIENT_CODES.has(e?.code));
    }
    return false;
};

export const formatErrorMessage = (err) => {
    if (!err) return "Unknown error";
    if (err.message) return err.message;
    if (err.error?.message) return err.error.message;
    if (err.name === "AggregateError" && Array.isArray(err.errors) && err.errors.length > 0) {
        return err.errors.map((e) => e?.message || e?.code).filter(Boolean).join("; ");
    }
    return err.code || String(err);
};

const uploadStreamOnce = (fileBuffer, folder) =>
    new Promise((resolve, reject) => {
        cloudinary.uploader
            .upload_stream({ folder, timeout: 60000 }, (error, result) => {
                if (error) return reject(error);
                resolve(result);
            })
            .end(fileBuffer);
    });

export const uploadToCloudinary = async (fileBuffer, folder, maxRetries = 2) => {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await uploadStreamOnce(fileBuffer, folder);
        } catch (err) {
            lastError = err;
            if (attempt < maxRetries && isTransientNetworkError(err)) {
                console.warn(
                    `Cloudinary upload transient failure (attempt ${attempt + 1}/${maxRetries + 1}), retrying:`,
                    formatErrorMessage(err)
                );
                await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
                continue;
            }
            throw err;
        }
    }
    throw lastError;
};

export default cloudinary;
