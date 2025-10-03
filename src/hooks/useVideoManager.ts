/**
 * Hook مبسط لإدارة الفيديوهات - متوافق مع جميع الصفحات
 * Simple Video Management Hook - Compatible with all pages
 */

import VideoService from '@/lib/services/video-service';
import { Video } from '@/types/player';
import { useCallback, useEffect, useState } from 'react';

export interface UseVideoManagerOptions {
  maxVideos?: number;
  allowedTypes?: string[];
  onError?: (error: string) => void;
  onSuccess?: (message: string) => void;
  onUpdate?: (videos: Video[]) => void; // callback لتحديث الفيديوهات
}

export interface UseVideoManagerReturn {
  // State
  videos: Video[];
  isUploading: boolean;
  uploadProgress: number;

  // Actions
  addVideo: (video: Video) => void;
  updateVideo: (index: number, video: Video) => void;
  deleteVideo: (index: number) => Promise<void>;
  uploadVideoFile: (file: File, userId: string) => Promise<boolean>;

  // Utils
  isValidUrl: (url: string) => boolean;
  getFileInfo: (file: File) => any;
}

export function useVideoManager(
  initialVideos: Video[] = [],
  options: UseVideoManagerOptions = {}
): UseVideoManagerReturn {
  const {
    maxVideos = 10,
    allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'],
    onError,
    onSuccess,
    onUpdate
  } = options;

  const [videos, setVideos] = useState<Video[]>(initialVideos);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // تحديث state عندما تتغير initialVideos
  useEffect(() => {
    setVideos(initialVideos);
  }, [initialVideos]);

  // إضافة فيديو جديد
  const addVideo = useCallback((video: Video) => {
    if (videos.length >= maxVideos) {
      onError?.(`يمكن إضافة ${maxVideos} فيديوهات كحد أقصى`);
      return;
    }

    if (!video.url.trim()) {
      onError?.('رابط الفيديو مطلوب');
      return;
    }

    if (!VideoService.isValidVideoUrl(video.url)) {
      onError?.('رابط الفيديو غير صالح');
      return;
    }

    const newVideos = [...videos, video];
    setVideos(newVideos);
    onUpdate?.(newVideos); // إرسال التحديث للصفحة الرئيسية
    onSuccess?.('تم إضافة الفيديو بنجاح');
  }, [videos, maxVideos, onError, onSuccess, onUpdate]);

  // تحديث فيديو موجود
  const updateVideo = useCallback((index: number, video: Video) => {
    if (index < 0 || index >= videos.length) {
      onError?.('فهرس الفيديو غير صالح');
      return;
    }

    if (!video.url.trim()) {
      onError?.('رابط الفيديو مطلوب');
      return;
    }

    if (!VideoService.isValidVideoUrl(video.url)) {
      onError?.('رابط الفيديو غير صالح');
      return;
    }

    const newVideos = videos.map((v, i) => i === index ? video : v);
    setVideos(newVideos);
    onUpdate?.(newVideos); // إرسال التحديث للصفحة الرئيسية
    onSuccess?.('تم تحديث الفيديو بنجاح');
  }, [videos, onError, onSuccess, onUpdate]);

  // حذف فيديو
  const deleteVideo = useCallback(async (index: number) => {
    if (index < 0 || index >= videos.length) {
      onError?.('فهرس الفيديو غير صالح');
      return;
    }

    const video = videos[index];

    try {
      // حذف من Supabase إذا كان ملف مرفوع
      if (video.url.includes('supabase.co')) {
        const result = await VideoService.deleteVideo(video.url);
        if (!result.success) {
          console.warn('فشل في حذف الملف من Supabase:', result.error);
        }
      }

      // حذف من القائمة
      const newVideos = videos.filter((_, i) => i !== index);
      setVideos(newVideos);
      onUpdate?.(newVideos); // إرسال التحديث للصفحة الرئيسية
      onSuccess?.('تم حذف الفيديو بنجاح');

    } catch (error) {
      console.error('خطأ في حذف الفيديو:', error);
      onError?.('فشل في حذف الفيديو');
    }
  }, [videos, onError, onSuccess, onUpdate]);

  // رفع ملف فيديو
  const uploadVideoFile = useCallback(async (file: File, userId: string): Promise<boolean> => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // التحقق من نوع الملف
      if (!allowedTypes.includes(file.type)) {
        onError?.(`نوع الملف غير مدعوم. الأنواع المدعومة: ${allowedTypes.join(', ')}`);
        return false;
      }

      // رفع الملف
      const result = await VideoService.uploadVideo(file, userId);

      if (!result.success) {
        onError?.(result.error || 'فشل في رفع الفيديو');
        return false;
      }

      // إضافة الفيديو للقائمة
      const newVideo: Video = {
        url: result.url || '',
        desc: file.name.replace(/\.[^/.]+$/, '') // إزالة امتداد الملف
      };

      addVideo(newVideo);
      onSuccess?.('تم رفع الفيديو بنجاح');
      return true;

    } catch (error) {
      console.error('خطأ في رفع الفيديو:', error);
      onError?.('فشل في رفع الفيديو');
      return false;
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, [allowedTypes, addVideo, onError, onSuccess, onUpdate]);

  // التحقق من صحة رابط الفيديو
  const isValidUrl = useCallback((url: string) => {
    return VideoService.isValidVideoUrl(url);
  }, []);

  // الحصول على معلومات الملف
  const getFileInfo = useCallback((file: File) => {
    return VideoService.getFileInfo(file);
  }, []);

  return {
    // State
    videos,
    isUploading,
    uploadProgress,

    // Actions
    addVideo,
    updateVideo,
    deleteVideo,
    uploadVideoFile,

    // Utils
    isValidUrl,
    getFileInfo
  };
}

export default useVideoManager;
