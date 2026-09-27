const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Upload buffer or direct image URL to Cloudinary
 * @param {Buffer|string} source - Buffer or direct HTTP/HTTPS Image URL
 * @param {string} folder - Cloudinary folder name
 * @param {string} uniqueId - Optional public ID suffix
 */
const uploadToCloudinary = async (source, folder = 'alumni_profiles', uniqueId = null) => {
  if (!source) return null;

  const publicId = uniqueId ? `alumni_${uniqueId.replace(/[^a-zA-Z0-9_-]/g, '_')}` : undefined;

  // 1. Direct Image URL Upload
  if (typeof source === 'string' && source.startsWith('http')) {
    try {
      const result = await cloudinary.uploader.upload(source, {
        folder: folder,
        ...(publicId ? { public_id: publicId, overwrite: true } : {}),
        resource_type: 'image',
        transformation: [
          { width: 400, height: 400, crop: 'thumb', gravity: 'face' },
          { fetch_format: 'auto', quality: 'auto' },
        ],
      });
      return {
        secure_url: result.secure_url,
        public_id: result.public_id,
      };
    } catch (err) {
      console.error(`❌ Cloudinary upload failed for URL ${source}:`, err.message);
      return null;
    }
  }

  // 2. Buffer Upload
  if (Buffer.isBuffer(source)) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: folder,
          ...(publicId ? { public_id: publicId, overwrite: true } : {}),
          resource_type: 'image',
        },
        (error, result) => {
          if (error) {
            reject(error);
          } else {
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          }
        }
      );
      uploadStream.end(source);
    });
  }

  return null;
};

// Delete image from Cloudinary
const deleteFromCloudinary = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
    return true;
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    return false;
  }
};

module.exports = {
  cloudinary,
  uploadToCloudinary,
  deleteFromCloudinary,
};
