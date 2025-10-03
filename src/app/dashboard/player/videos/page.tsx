'use client';

import { Button } from '@/components/ui/button';
import SimpleVideoManager from '@/components/video/SimpleVideoManager';
import { actionLogService } from '@/lib/admin/action-logs';
import { auth, db } from '@/lib/firebase/config';
import type { Video } from '@/types/player';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { motion } from 'framer-motion';
import {
    AlertCircle,
    CheckCircle,
    ExternalLink,
    Eye,
    FileVideo,
    Loader,
    Play,
    Share2,
    Star,
    Target,
    Trash2,
    TrendingUp,
    Upload,
    Youtube
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';

export default function VideosPage(props: any) {
  const router = useRouter();
  const t = (key: string) => key;
  const locale = 'ar';
  const isRTL = true;
  const [user, loading, authError] = useAuthState(auth);
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showVideosSection, setShowVideosSection] = useState(false);
  const [scrollToVideos, setScrollToVideos] = useState(false);
  const MAX_VIDEOS = 10;

  // حساب إحصائيات الفيديوهات
  const videoStats = {
    total: videos.length,
    uploaded: videos.filter(v => v.url.includes('supabase.co')).length,
    external: videos.filter(v =>
      v.url.includes('youtube.com') ||
      v.url.includes('youtu.be') ||
      v.url.includes('tiktok.com') ||
      v.url.includes('instagram.com')
    ).length,
    available: MAX_VIDEOS - videos.length
  };

  // دالة لاستخراج معرف فيديو يوتيوب
  const getYouTubeVideoId = (url: string): string => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : '';
  };

  // جلب الفيديوهات من Firebase
  useEffect(() => {
    const fetchVideos = async () => {
      if (!user) {
        console.log('المستخدم غير مسجل دخول، إعادة توجيه...');
        router.push('/auth/login');
        return;
      }

      try {
        console.log('جاري جلب الفيديوهات للمستخدم:', user.uid);
        setIsLoading(true);
        const playerDoc = await getDoc(doc(db, 'players', user.uid));

        if (playerDoc.exists()) {
          const data = playerDoc.data();
          console.log('تم العثور على بيانات اللاعب:', data);
          // تأكد أن كل فيديو له desc نصي وليس undefined
          const safeVideos = (data.videos || []).map((v: any) => ({
            url: v.url,
            desc: v.desc ?? ''
          }));
          console.log('الفيديوهات المحملة:', safeVideos);
          setVideos(safeVideos);
        } else {
          console.log('لا توجد بيانات للاعب، إنشاء قائمة فارغة');
          setVideos([]);
        }
      } catch (error) {
        console.error('خطأ في جلب الفيديوهات:', error);
        setSaveMessage({ type: 'error', text: 'حدث خطأ أثناء جلب الفيديوهات' });
        setVideos([]);
      } finally {
        setIsLoading(false);
      }
    };

    if (user && !loading) {
      fetchVideos();
    }
  }, [user, loading, router]);

  // التحكم في عرض قسم الفيديوهات
  useEffect(() => {
    if (videos.length > 0) {
      setShowVideosSection(true);
    }
  }, [videos]);

  // Scroll تلقائي إلى قسم الفيديوهات
  useEffect(() => {
    if (scrollToVideos) {
      const videosSection = document.getElementById('videos-section');
      if (videosSection) {
        videosSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
        setScrollToVideos(false);
      }
    }
  }, [scrollToVideos]);

  // حفظ الفيديوهات في Firebase
  const handleSaveVideos = async () => {
    if (!user) return;

    try {
      setIsSaving(true);

      // حفظ الفيديوهات في Firebase
      await updateDoc(doc(db, 'players', user.uid), {
        videos: videos,
        updated_at: new Date()
      });

      // التأكد من تسجيل رفع الفيديوهات الجديدة وإرسال إشعار للمستخدم
      const newVideos = videos
        .map((v, idx) => ({ v, idx }))
        .filter(({ v }) => v.url && !(v as any).status);

      for (const { v, idx } of newVideos) {
        const videoId = `${user.uid}_${idx}`;
        await actionLogService.ensureUploadLoggedAndNotified({
          videoId,
          playerId: user.uid,
          playerName: user.displayName || user.email || 'مستخدم',
          videoTitle: v.desc || v.url,
          notificationTitle: 'تم رفع الفيديو',
          notificationMessage: 'تم رفع الفيديو وهو الآن قيد المراجعة من فريقنا.'
        });
      }

      setHasUnsavedChanges(false);
      setSaveMessage({ type: 'success', text: 'تم حفظ التغييرات بنجاح' });

      // إخفاء الرسالة بعد 3 ثواني
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (error) {
      console.error('خطأ في حفظ الفيديوهات:', error);
      setSaveMessage({ type: 'error', text: 'حدث خطأ أثناء حفظ الفيديوهات' });
    } finally {
      setIsSaving(false);
    }
  };

  // تحديث الفيديوهات
  const handleUpdateVideos = async (newVideos: Video[]) => {
    // تأكد أن كل فيديو له desc نصي وليس undefined
    const safeVideos = newVideos.map((v: any) => ({
      url: v.url,
      desc: v.desc ?? ''
    }));

    const previousLength = videos.length;
    setVideos(safeVideos);
    setHasUnsavedChanges(true);

    // إذا تم إضافة فيديو جديد، احفظ تلقائياً في Firebase
    if (safeVideos.length > previousLength && safeVideos.length > 0) {
      try {
        console.log('💾 حفظ تلقائي للفيديوهات الجديدة...');
        await updateDoc(doc(db, 'players', user!.uid), {
          videos: safeVideos,
          updated_at: new Date()
        });
        console.log('✅ تم حفظ الفيديوهات تلقائياً');
        setHasUnsavedChanges(false);
        setSaveMessage({ type: 'success', text: 'تم حفظ الفيديو الجديد تلقائياً' });

        // إخفاء رسالة النجاح بعد 3 ثوان
        setTimeout(() => {
          setSaveMessage(null);
        }, 3000);
      } catch (error) {
        console.error('❌ خطأ في الحفظ التلقائي:', error);
        setSaveMessage({ type: 'error', text: 'تم إضافة الفيديو لكن فشل في الحفظ التلقائي' });
      }

      setTimeout(() => {
        setScrollToVideos(true);
      }, 500); // انتظار قصير للتأكد من تحديث الواجهة
    }
  };

  // التحقق من وجود تغييرات غير محفوظة عند مغادرة الصفحة
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  if (loading || isLoading) {
    return (
        <div className="flex items-center justify-center min-h-96">
          <div className="flex flex-col items-center gap-4">
            <Loader className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-gray-600">جاري التحميل...</p>
          </div>
        </div>
    );
  }

  // محتوى الصفحة الرئيسي (عرض الفيديوهات)
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      <div className="container p-4 mx-auto max-w-7xl">
        {/* العنوان الرئيسي */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🎥 إدارة الفيديوهات
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            اعرض مهاراتك ومواهبك من خلال الفيديوهات المميزة
          </p>
        </motion.div>

        {/* الكروت الإحصائية المحسنة */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4"
        >
          <div className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-blue-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between">
          <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">إجمالي الفيديوهات</p>
                  <p className="text-3xl font-bold text-blue-600">{videoStats.total}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <FileVideo className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm text-gray-500">
                <TrendingUp className="w-4 h-4 ml-1" />
                <span>من أصل {MAX_VIDEOS} متاح</span>
              </div>
            </div>
          </div>

          <div className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-green-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">ملفات مرفوعة</p>
                  <p className="text-3xl font-bold text-green-600">{videoStats.uploaded}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <Upload className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm text-gray-500">
                <FileVideo className="w-4 h-4 ml-1" />
                <span>ملفات محلية</span>
          </div>
        </div>
          </div>

          <div className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-red-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between">
          <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">روابط خارجية</p>
                  <p className="text-3xl font-bold text-red-600">{videoStats.external}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-full">
                  <Youtube className="w-6 h-6 text-red-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm text-gray-500">
                <ExternalLink className="w-4 h-4 ml-1" />
                <span>يوتيوب، تيك توك</span>
          </div>
        </div>
      </div>

          <div className="group relative overflow-hidden bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500 to-purple-600 opacity-0 group-hover:opacity-10 transition-opacity duration-300"></div>
            <div className="relative p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 mb-1">المساحة المتاحة</p>
                  <p className="text-3xl font-bold text-purple-600">{videoStats.available}</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <Target className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm text-gray-500">
                <Star className="w-4 h-4 ml-1" />
                <span>فيديوهات إضافية</span>
              </div>
            </div>
      </div>
        </motion.div>

        {/* ملاحظات وتعليمات محسنة */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-8"
        >
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <AlertCircle className="w-6 h-6 text-yellow-600" />
              </div>
              <h3 className="text-lg font-semibold text-yellow-800">معلومات مهمة</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-yellow-700">
                  <FileVideo className="w-4 h-4" />
                  <span>الحد الأقصى: {MAX_VIDEOS} فيديوهات</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-yellow-700">
                  <Upload className="w-4 h-4" />
                  <span>الصيغ المدعومة: MP4, AVI, MOV</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-yellow-700">
                  <Eye className="w-4 h-4" />
                  <span>الجودة المطلوبة: 720p على الأقل</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-yellow-700">
                  <Star className="w-4 h-4" />
                  <span>يجب أن يظهر الفيديو مهاراتك بوضوح</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* دليل المنصات المحسن */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mb-8"
        >
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">📋 دليل رفع الفيديوهات</h2>
            <p className="text-gray-600">اختر الطريقة المناسبة لك واتبع الخطوات البسيطة</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* يوتيوب */}
            <div className="group relative bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden border-2 border-transparent hover:border-red-200">
              <div className="absolute inset-0 bg-gradient-to-br from-red-500 to-red-600 opacity-0 group-hover:opacity-5 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-red-100 rounded-xl">
                    <Youtube className="w-8 h-8 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">من يوتيوب</h3>
                    <p className="text-sm text-gray-600">أسهل طريقة - فقط انسخ الرابط</p>
                  </div>
                </div>

                <div className="bg-red-50 rounded-lg p-4 mb-4">
                  <h4 className="font-semibold text-red-800 mb-2">📝 الخطوات:</h4>
                  <ol className="space-y-2 text-sm text-red-700">
                    <li className="flex items-start gap-2">
                      <span className="bg-red-200 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">1</span>
                      <span>اذهب إلى فيديو يوتيوب الخاص بك</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-red-200 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">2</span>
                      <span>اضغط على زر "مشاركة" أسفل الفيديو</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-red-200 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">3</span>
                      <span>انسخ الرابط (Ctrl+C)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-red-200 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">4</span>
                      <span>الصق الرابط في الحقل أدناه</span>
                    </li>
          </ol>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>لا تحتاج لرفع ملف</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>سريع وسهل</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>جودة عالية</span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-xs text-yellow-800 font-medium">⚠️ مهم: تأكد من أن الفيديو عام (Public) أو غير مدرج (Unlisted)</p>
                </div>
              </div>
        </div>

        {/* تيك توك */}
            <div className="group relative bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden border-2 border-transparent hover:border-gray-300">
              <div className="absolute inset-0 bg-gradient-to-br from-black to-gray-800 opacity-0 group-hover:opacity-5 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-gray-100 rounded-xl">
                    <Share2 className="w-8 h-8 text-gray-800" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">من تيك توك</h3>
                    <p className="text-sm text-gray-600">مثالي للفيديوهات القصيرة</p>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4 mb-4">
                  <h4 className="font-semibold text-gray-800 mb-2">📝 الخطوات:</h4>
                  <ol className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-start gap-2">
                      <span className="bg-gray-200 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">1</span>
                      <span>افتح تطبيق تيك توك</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-gray-200 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">2</span>
                      <span>اذهب إلى الفيديو المطلوب</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-gray-200 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">3</span>
                      <span>اضغط على زر "مشاركة" (Share)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-gray-200 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">4</span>
                      <span>اختر "نسخ الرابط" (Copy Link)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-gray-200 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">5</span>
                      <span>الصق الرابط في الحقل أدناه</span>
                    </li>
                  </ol>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>مثالي للمهارات السريعة</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>فيديوهات قصيرة ومؤثرة</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>انتشار واسع</span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-800 font-medium">💡 نصائح: مثالي لعرض المهارات السريعة والتقنيات</p>
                </div>
              </div>
            </div>

            {/* رفع مباشر */}
            <div className="group relative bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 overflow-hidden border-2 border-transparent hover:border-blue-200">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-blue-600 opacity-0 group-hover:opacity-5 transition-opacity duration-300"></div>
              <div className="relative p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 bg-blue-100 rounded-xl">
                    <FileVideo className="w-8 h-8 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">رفع مباشر</h3>
                    <p className="text-sm text-gray-600">من جهازك مباشرة</p>
                  </div>
          </div>

                <div className="bg-blue-50 rounded-lg p-4 mb-4">
                  <h4 className="font-semibold text-blue-800 mb-2">📝 الخطوات:</h4>
                  <ol className="space-y-2 text-sm text-blue-700">
                    <li className="flex items-start gap-2">
                      <span className="bg-blue-200 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">1</span>
                      <span>اضغط على "إضافة فيديو جديد" أدناه</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-blue-200 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">2</span>
                      <span>اختر "رفع ملف"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-blue-200 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">3</span>
                      <span>اختر ملف الفيديو من جهازك</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-blue-200 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">4</span>
                      <span>انتظر اكتمال الرفع</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-blue-200 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">5</span>
                      <span>أضف وصفاً للفيديو</span>
                    </li>
          </ol>
        </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>تحكم كامل في الجودة</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>لا تحتاج لحساب خارجي</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>أمان وخصوصية</span>
                  </div>
                </div>

                <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-xs text-orange-800 font-medium">📏 الحد الأقصى: 100 ميجابايت - الصيغ المدعومة: MP4, AVI, MOV</p>
                </div>
              </div>
            </div>
          </div>

          {/* ملاحظة إضافية */}
          <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Star className="w-5 h-5 text-green-600" />
              </div>
        <div>
                <h3 className="font-semibold text-green-800">💡 نصيحة مهمة</h3>
                <p className="text-sm text-green-700 mt-1">
                  يمكنك استخدام أي من الطرق الثلاث أعلاه. الطريقة الأسهل هي نسخ رابط من يوتيوب أو تيك توك،
                  أما إذا كان لديك فيديو محفوظ على جهازك فيمكنك رفعه مباشرة.
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* عرض الفيديوهات المضافة */}
        {videos.length > 0 && (
          <motion.div
            id="videos-section"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="mb-8"
          >
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-teal-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-xl">
                    <Play className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">🎥 فيديوهاتك المضافة</h2>
                    <p className="text-green-100">عرض وتنظيم جميع فيديوهاتك</p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {videos.map((video, index) => {
                    const isExternalLink = video.url.includes('youtube.com') ||
                                         video.url.includes('youtu.be') ||
                                         video.url.includes('tiktok.com') ||
                                         video.url.includes('instagram.com');
                    const isUploadedFile = video.url.includes('supabase.co');

                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="group relative bg-gray-50 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300"
                      >
                        {/* شريط الحالة */}
                        <div className={`h-1 w-full ${
                          isExternalLink ? 'bg-gradient-to-r from-red-500 to-pink-500' :
                          isUploadedFile ? 'bg-gradient-to-r from-blue-500 to-cyan-500' :
                          'bg-gradient-to-r from-gray-400 to-gray-500'
                        }`}></div>

                        <div className="p-4">
                          {/* أيقونة النوع */}
                          <div className="flex items-center gap-3 mb-3">
                            <div className={`p-2 rounded-lg ${
                              isExternalLink ? 'bg-red-100' :
                              isUploadedFile ? 'bg-blue-100' :
                              'bg-gray-100'
                            }`}>
                              {isExternalLink ? (
                                <Youtube className="w-5 h-5 text-red-600" />
                              ) : isUploadedFile ? (
                                <FileVideo className="w-5 h-5 text-blue-600" />
                              ) : (
                                <Share2 className="w-5 h-5 text-gray-600" />
                              )}
                            </div>
                            <div className="flex-1">
                              <div className={`text-xs font-medium px-2 py-1 rounded-full ${
                                isExternalLink ? 'bg-red-100 text-red-700' :
                                isUploadedFile ? 'bg-blue-100 text-blue-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {isExternalLink ? 'رابط خارجي' :
                                 isUploadedFile ? 'ملف مرفوع' :
                                 'رابط عام'}
                              </div>
                            </div>
                          </div>

                          {/* معاينة الفيديو */}
                          <div className="relative mb-3">
                            <div className="aspect-video bg-gray-200 rounded-lg overflow-hidden">
                              {isExternalLink ? (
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
                                      <Youtube className="w-6 h-6 text-white" />
                                    </div>
                                  </div>
                                  <div className="absolute top-2 right-2 bg-red-600 text-white text-xs px-2 py-1 rounded">
                                    YouTube
                                  </div>
                                </div>
                              ) : isUploadedFile ? (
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
                                    <Share2 className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                                    <p className="text-sm text-gray-600 font-medium">رابط عام</p>
                                  </div>
                                </div>
                              )}
        </div>
      </div>

                          {/* معلومات الفيديو */}
                          <div className="space-y-2">
                            <h3 className="font-semibold text-gray-900 line-clamp-2">
                              {video.desc || 'فيديو بدون عنوان'}
                            </h3>

                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Eye className="w-3 h-3" />
                              <span>مشاهدة</span>
                              <span>•</span>
                              <span>{isExternalLink ? 'رابط خارجي' : 'ملف محلي'}</span>
                            </div>

                            {/* أزرار الإجراءات */}
                            <div className="flex gap-2 pt-2">
                              <button
                                className="flex-1 px-3 py-2 text-xs bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                                onClick={() => window.open(video.url, '_blank')}
                              >
                                <Play className="w-3 h-3 inline ml-1" />
                                تشغيل
                              </button>
                              <button
                                className="px-3 py-2 text-xs bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                                title="فتح الرابط"
                                onClick={() => window.open(video.url, '_blank')}
                              >
                                <ExternalLink className="w-3 h-3" />
                              </button>
                              <button
                                className="px-3 py-2 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                                title="حذف الفيديو"
                                onClick={async () => {
                                  if (confirm('هل أنت متأكد من حذف هذا الفيديو؟')) {
                                    try {
                                      // حذف من Supabase إذا كان ملف مرفوع
                                      if (isUploadedFile) {
                                        const response = await fetch(`/api/upload/video?url=${encodeURIComponent(video.url)}`, {
                                          method: 'DELETE'
                                        });
                                        if (!response.ok) {
                                          throw new Error('فشل في حذف الملف من Supabase');
                                        }
                                      }

                                      // حذف من القائمة
                                      const updatedVideos = videos.filter((_, i) => i !== index);
                                      handleUpdateVideos(updatedVideos);

                                      alert('تم حذف الفيديو بنجاح');
                                    } catch (error) {
                                      console.error('خطأ في حذف الفيديو:', error);
                                      alert('حدث خطأ في حذف الفيديو');
                                    }
                                  }
                                }}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>
          </motion.div>
        )}

      {/* مدير الفيديوهات */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.0 }}
          className="mb-8"
        >
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 rounded-xl">
                  <Upload className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">➕ إضافة فيديوهات جديدة</h2>
                  <p className="text-blue-100">أضف فيديوهات جديدة من أي منصة</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <SimpleVideoManager
        videos={videos}
        onUpdate={handleUpdateVideos}
        maxVideos={MAX_VIDEOS}
                userId={user?.uid}
                showUploadButton={true}
                showEditButton={true}
                showDeleteButton={true}
                onVideoAdded={() => {
                  // scroll تلقائي إلى قسم الفيديوهات بعد إضافة فيديو
                  setTimeout(() => {
                    setScrollToVideos(true);
                  }, 300);
                }}
              />
            </div>
          </div>
        </motion.div>

        {/* زر الحفظ المحسن */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.0 }}
          className="flex justify-center mb-8"
        >
          <div className="relative">
        <Button
          onClick={handleSaveVideos}
          disabled={isSaving}
              className="group relative px-12 py-4 text-lg bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-bold shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              <div className="flex items-center gap-3">
                {isSaving ? (
                  <>
                    <Loader className="w-6 h-6 animate-spin" />
                    <span>جاري الحفظ...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-6 h-6" />
                    <span>حفظ جميع التغييرات</span>
                  </>
                )}
              </div>
              {hasUnsavedChanges && !isSaving && (
                <div className="absolute -top-2 -right-2 w-4 h-4 bg-orange-500 rounded-full animate-pulse"></div>
              )}
        </Button>
            {hasUnsavedChanges && (
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-sm text-orange-600 font-medium">
                لديك تغييرات غير محفوظة
      </div>
            )}
          </div>
        </motion.div>

        {/* رسائل الحفظ المحسنة */}
      {saveMessage && (
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className={`fixed top-4 right-4 z-50 p-6 rounded-xl shadow-2xl max-w-sm ${
              saveMessage.type === 'success'
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
                : 'bg-gradient-to-r from-red-500 to-rose-600 text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
            {saveMessage.type === 'success' ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  <AlertCircle className="w-6 h-6" />
                )}
              </div>
              <div>
                <p className="font-semibold">
                  {saveMessage.type === 'success' ? 'تم بنجاح!' : 'حدث خطأ!'}
                </p>
                <p className="text-sm opacity-90">{saveMessage.text}</p>
          </div>
        </div>
          </motion.div>
      )}

        {/* مساحة إضافية في الأسفل */}
        <div className="h-20"></div>
      </div>
    </div>
  );
}
