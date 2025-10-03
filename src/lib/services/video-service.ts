/**
 * خدمة إدارة الفيديوهات - متوافقة مع جميع الصفحات
 * Video Management Service - Compatible with all pages
 */

export interface VideoUploadResult {
  success: boolean;
  url?: string;
  error?: string;
  details?: any;
}

export interface VideoDeleteResult {
  success: boolean;
  error?: string;
}

export class VideoService {
  private static readonly BUCKET_NAME = 'videos';
  private static readonly MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
  private static readonly ALLOWED_TYPES = [
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/avi',
    'video/mov'
  ];

  /**
   * رفع فيديو جديد
   */
  static async uploadVideo(file: File, userId: string): Promise<VideoUploadResult> {
    try {
      // التحقق من صحة البيانات
      const validation = this.validateFile(file);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error
        };
      }

      // إنشاء مسار الملف
      const filePath = this.generateFilePath(file, userId);

      // رفع الملف
      const response = await fetch('/api/upload/video', {
        method: 'POST',
        body: this.createFormData(file, userId)
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || 'فشل في رفع الفيديو',
          details: result.details
        };
      }

      return {
        success: true,
        url: result.url,
        details: result
      };

    } catch (error) {
      console.error('❌ خطأ في VideoService.uploadVideo:', error);
      return {
        success: false,
        error: 'خطأ في رفع الفيديو',
        details: error
      };
    }
  }

  /**
   * حذف فيديو
   */
  static async deleteVideo(videoUrl: string): Promise<VideoDeleteResult> {
    try {
      const response = await fetch(`/api/upload/video?url=${encodeURIComponent(videoUrl)}`, {
        method: 'DELETE'
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || 'فشل في حذف الفيديو'
        };
      }

      return {
        success: true
      };

    } catch (error) {
      console.error('❌ خطأ في VideoService.deleteVideo:', error);
      return {
        success: false,
        error: 'خطأ في حذف الفيديو'
      };
    }
  }

  /**
   * التحقق من صحة الملف
   */
  private static validateFile(file: File): { valid: boolean; error?: string } {
    // التحقق من نوع الملف
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: `نوع الملف غير مدعوم. الأنواع المدعومة: ${this.ALLOWED_TYPES.join(', ')}`
      };
    }

    // التحقق من حجم الملف
    if (file.size > this.MAX_FILE_SIZE) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      const maxSizeMB = (this.MAX_FILE_SIZE / (1024 * 1024)).toFixed(0);

      return {
        valid: false,
        error: `حجم الفيديو كبير جداً! حجم الملف: ${fileSizeMB} ميجابايت، الحد الأقصى المسموح: ${maxSizeMB} ميجابايت`
      };
    }

    return { valid: true };
  }

  /**
   * إنشاء مسار الملف
   */
  private static generateFilePath(file: File, userId: string): string {
    const timestamp = Date.now();
    const fileExt = file.name.split('.').pop();
    const fileName = file.name.split('.').slice(0, -1).join('.');
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9]/g, '_');

    return `${userId}/${timestamp}_${cleanFileName}.${fileExt}`;
  }

  /**
   * إنشاء FormData للرفع
   */
  private static createFormData(file: File, userId: string): FormData {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);
    return formData;
  }

  /**
   * الحصول على معلومات الملف
   */
  static getFileInfo(file: File) {
    return {
      name: file.name,
      size: file.size,
      sizeMB: (file.size / (1024 * 1024)).toFixed(2),
      type: file.type,
      lastModified: new Date(file.lastModified)
    };
  }

  /**
   * التحقق من صحة رابط الفيديو
   */
  static isValidVideoUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'https:' || urlObj.protocol === 'http:';
    } catch {
      return false;
    }
  }
}

// تصدير للاستخدام في الصفحات الأخرى
export default VideoService;


