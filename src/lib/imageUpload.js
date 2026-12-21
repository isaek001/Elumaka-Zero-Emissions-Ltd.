/**
 * Client-side helpers for uploading product / category photos picked from the
 * administrator's device.
 *
 * Photos are validated, downscaled and re-encoded in the browser before they
 * are uploaded, so admins can use normal phone or camera photos without
 * worrying about file size.
 */

export const IMAGE_INPUT_ACCEPT = 'image/jpeg,image/png,image/webp'
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024
export const MAX_IMAGE_DIMENSION = 1600

const KEEP_ORIGINAL_BYTES = 500 * 1024
const MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file)
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The image could not be read.'))
    }
    image.src = url
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The image could not be prepared for upload.'))),
      type,
      quality,
    )
  })
}

export function validateImageFile(file) {
  if (!file) return 'Choose an image file.'
  const type = String(file.type || '').toLowerCase()
  if (!ALLOWED_IMAGE_TYPES.includes(type)) {
    return `${file.name || 'That file'} is not a supported image. Use a JPG, PNG or WebP photo.`
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${file.name || 'That image'} is larger than 20 MB. Choose a smaller photo.`
  }
  return ''
}

/**
 * Validate and prepare a photo for upload.
 * Returns `{ blob, contentType, extension }`.
 */
export async function prepareImageFile(file) {
  const problem = validateImageFile(file)
  if (problem) throw new Error(problem)

  const originalType = String(file.type || '').toLowerCase()
  const originalExtension = MIME_EXTENSIONS[originalType] || 'jpg'

  let source
  try {
    source = await loadBitmap(file)
  } catch {
    // Some browsers cannot decode an image before upload; send the original.
    return { blob: file, contentType: originalType, extension: originalExtension }
  }

  try {
    const width = source.width || source.naturalWidth || 0
    const height = source.height || source.naturalHeight || 0
    if (!width || !height) throw new Error('The image has no dimensions.')

    const longest = Math.max(width, height)
    if (file.size <= KEEP_ORIGINAL_BYTES && longest <= MAX_IMAGE_DIMENSION) {
      return { blob: file, contentType: originalType, extension: originalExtension }
    }

    const scale = Math.min(1, MAX_IMAGE_DIMENSION / longest)
    const targetWidth = Math.max(1, Math.round(width * scale))
    const targetHeight = Math.max(1, Math.round(height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Your browser could not process this image.')

    // Flatten any transparency onto white so JPEG conversion stays clean.
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, targetWidth, targetHeight)
    context.drawImage(source, 0, 0, targetWidth, targetHeight)

    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.86)
    return { blob, contentType: 'image/jpeg', extension: 'jpg', width: targetWidth, height: targetHeight }
  } finally {
    source?.close?.()
  }
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The image could not be read.'))
    reader.readAsDataURL(blob)
  })
}
