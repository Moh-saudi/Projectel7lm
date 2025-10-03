/**
 * مكون إدارة الفيديوهات المبسط - متوافق مع جميع الصفحات
 * Simple Video Manager Component - Compatible with all pages
 */

'use client';

import useVideoManager from '@/hooks/useVideoManager';
import { Video } from '@/types/player';
import { AnimatePresence, motion } from 'framer-motion';
import {
    Edit3,
    FileVideo,
    Play,
    Plus,
    Save,
    Trash2,
    Upload,
    X
} from 'lucide-react';
import dynamic from 'next/dynamic';
import React, { useRef, useState } from 'react';

const ReactPlayer = dynamic(() => import('react-player'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-gray-200 animate-pulse rounded-lg flex items-center justify-center">
      جاري تحميل الفيديو...
    </div>
  )
});

interface SimpleVideoManagerProps {
  videos: Video[];
  onUpdate: (videos: Video[]) => void;
  maxVideos?: number;
  allowedTypes?: string[];
  userId?: string;
  showUploadButton?: boolean;
  showEditButton?: boolean;
  showDeleteButton?: boolean;
  onVideoAdded?: () => void; // callback عند إضافة فيديو
}

const SimpleVideoManager: React.FC<SimpleVideoManagerProps> = ({
  videos = [],
  onUpdate,
  maxVideos = 10,
  allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'],
  userId,
  showUploadButton = true,
  showEditButton = true,
  showDeleteButton = true,
  onVideoAdded
}) => {
  const [isAddingVideo, setIsAddingVideo] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newVideoDesc, setNewVideoDesc] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editVideoDesc, setEditVideoDesc] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    isUploading,
    addVideo,
    updateVideo,
    deleteVideo,
    uploadVideoFile,
    isValidUrl
  } = useVideoManager(videos, {
    maxVideos,
    allowedTypes,
    onError: (error) => alert(error),
    onSuccess: (message) => console.log(message),
    onUpdate: onUpdate // تمرير callback التحديث
  });

  // دالة لاستخراج معرف فيديو يوتيوب
  const getYouTubeVideoId = (url: string): string => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  };

  // إضافة فيديو جديد
  const handleAddVideo = () => {
    if (!newVideoUrl.trim()) {
      alert('رابط الفيديو مطلوب');
      return;
    }

    if (!isValidUrl(newVideoUrl)) {
      alert('رابط الفيديو غير صالح');
      return;
    }

    const newVideo: Video = {
      url: newVideoUrl.trim(),
      desc: newVideoDesc.trim()
    };

    addVideo(newVideo);

    // إعادة تعيين الحقول وإغلاق النموذج
    setNewVideoUrl('');
    setNewVideoDesc('');
    setIsAddingVideo(false);

    // استدعاء callback إذا كان موجوداً
    onVideoAdded?.();
  };

  // بدء تعديل فيديو
  const handleStartEdit = (index: number) => {
    const video = videos[index];
    setEditingIndex(index);
    setEditVideoUrl(video.url);
    setEditVideoDesc(video.desc || '');
  };

  // حفظ تعديل الفيديو
  const handleSaveEdit = () => {
    if (editingIndex === null) return;

    if (!editVideoUrl.trim()) {
      alert('رابط الفيديو مطلوب');
      return;
    }

    if (!isValidUrl(editVideoUrl)) {
      alert('رابط الفيديو غير صالح');
      return;
    }

    const updatedVideo: Video = {
      url: editVideoUrl.trim(),
      desc: editVideoDesc.trim()
    };

    updateVideo(editingIndex, updatedVideo);
    setEditingIndex(null);
    setEditVideoUrl('');
    setEditVideoDesc('');
  };

  // إلغاء التعديل
  const handleCancelEdit = () => {
    setEditingIndex(null);
    setEditVideoUrl('');
    setEditVideoDesc('');
  };

  // حذف فيديو
  const handleDeleteVideo = async (index: number) => {
    if (confirm('هل أنت متأكد من حذف هذا الفيديو؟')) {
      await deleteVideo(index);
    }
  };

  // رفع ملف فيديو
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !userId) return;

    const success = await uploadVideoFile(file, userId);

    // إعادة تعيين input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // إغلاق نموذج الإضافة إذا كان مفتوحاً
    if (success && isAddingVideo) {
      setIsAddingVideo(false);
    }

    // استدعاء callback إذا كان الرفع ناجحاً
    if (success) {
      onVideoAdded?.();
    }
  };

  return (
    <div className="space-y-4">
      {/* زر إضافة فيديو */}
      {showUploadButton && (
        <div className="flex gap-2">
          <button
            onClick={() => setIsAddingVideo(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            إضافة فيديو
          </button>

          {userId && (
            <label className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />
              رفع ملف
              <input
                ref={fileInputRef}
                type="file"
                accept={allowedTypes.join(',')}
                onChange={handleFileUpload}
                className="hidden"
                disabled={isUploading}
              />
            </label>
          )}
        </div>
      )}

      {/* نموذج إضافة فيديو */}
      <AnimatePresence>
        {isAddingVideo && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 border border-gray-300 rounded-lg bg-gray-50"
          >
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  رابط الفيديو
                </label>
                <input
                  type="url"
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  وصف الفيديو (اختياري)
                </label>
                <input
                  type="text"
                  value={newVideoDesc}
                  onChange={(e) => setNewVideoDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="وصف مختصر للفيديو..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleAddVideo}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  إضافة
                </button>
                <button
                  onClick={() => setIsAddingVideo(false)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                  إلغاء
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* قائمة الفيديوهات */}
      <div className="space-y-3">
        {videos.map((video, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 border border-gray-300 rounded-lg bg-white"
          >
            {editingIndex === index ? (
              // وضع التعديل
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    رابط الفيديو
                  </label>
                   <input
                     type="url"
                     value={editVideoUrl}
                     onChange={(e) => setEditVideoUrl(e.target.value)}
                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                     title="رابط الفيديو"
                   />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    وصف الفيديو
                  </label>
                   <input
                     type="text"
                     value={editVideoDesc}
                     onChange={(e) => setEditVideoDesc(e.target.value)}
                     className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                     title="وصف الفيديو"
                   />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleSaveEdit}
                    className="flex items-center gap-2 px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
                  >
                    <Save className="w-3 h-3" />
                    حفظ
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center gap-2 px-3 py-1 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors text-sm"
                  >
                    <X className="w-3 h-3" />
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              // وضع العرض
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Play className="w-4 h-4 text-blue-600" />
                    <span className="font-medium">الفيديو {index + 1}</span>
                  </div>

                  <div className="flex gap-1">
                    {showEditButton && (
                      <button
                        onClick={() => handleStartEdit(index)}
                        className="p-1 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                        title="تعديل"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {showDeleteButton && (
                      <button
                        onClick={() => handleDeleteVideo(index)}
                        className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {video.desc && (
                  <p className="text-sm text-gray-600">{video.desc}</p>
                )}

                {/* معاينة الفيديو */}
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  {video.url.includes('youtube.com') || video.url.includes('youtu.be') ? (
                    // معاينة يوتيوب
                    <div className="w-full h-full relative">
                      <img
                        src={`https://img.youtube.com/vi/${getYouTubeVideoId(video.url)}/maxresdefault.jpg`}
                        alt="معاينة فيديو يوتيوب"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `https://img.youtube.com/vi/${getYouTubeVideoId(video.url)}/hqdefault.jpg`;
                        }}
                      />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="p-3 bg-red-600 rounded-full hover:bg-red-700 transition-colors cursor-pointer">
                          <Play className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
                        YouTube
                      </div>
                    </div>
                  ) : video.url.includes('supabase.co') ? (
                    // معاينة ملف مرفوع
                    <div className="w-full h-full relative">
                      <video
                        src={video.url}
                        className="w-full h-full object-cover"
                        preload="metadata"
                        muted
                      />
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="p-3 bg-blue-600 rounded-full hover:bg-blue-700 transition-colors cursor-pointer">
                          <Play className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="absolute top-2 right-2 bg-blue-600 text-white text-xs px-2 py-1 rounded">
                        ملف محلي
                      </div>
                    </div>
                  ) : (
                    // رابط عام
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                      <div className="text-center">
                        <FileVideo className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                        <p className="text-sm text-gray-600 font-medium">رابط عام</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* رسالة عدم وجود فيديوهات */}
      {videos.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <FileVideo className="w-12 h-12 mx-auto mb-2 text-gray-400" />
          <p>لا توجد فيديوهات</p>
        </div>
      )}

      {/* مؤشر التحميل */}
      {isUploading && (
        <div className="text-center py-4">
          <div className="inline-flex items-center gap-2 text-blue-600">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            جاري رفع الفيديو...
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleVideoManager;
