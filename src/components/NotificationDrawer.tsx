import { useState } from 'react';
import { Notice } from '../types';
import { Icon } from './Icons';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notices: Notice[];
  readNoticeIds: string[];
  onMarkAsRead: (noticeId: string) => void;
  onMarkAllAsRead: () => void;
}

export function NotificationDrawer({
  isOpen,
  onClose,
  notices,
  readNoticeIds,
  onMarkAsRead,
  onMarkAllAsRead
}: NotificationDrawerProps) {
  const [activeTab, setActiveTab] = useState<'ALL' | 'UNREAD' | 'URGENT'>('ALL');
  const [expandedImage, setExpandedImage] = useState<string | null>(null);

  // Filter out expired notices for student view
  const activeNotices = notices.filter(n => !n.isExpired);

  // Calculate unread count
  const unreadCount = activeNotices.filter(n => !readNoticeIds.includes(n.id)).length;

  const filteredNotices = activeNotices.filter(notice => {
    const isRead = readNoticeIds.includes(notice.id);
    if (activeTab === 'UNREAD') return !isRead;
    if (activeTab === 'URGENT') return notice.category === 'Urgent' || notice.category === 'Exam Alert';
    return true;
  });

  const getCategoryBadge = (category?: string) => {
    switch (category) {
      case 'Urgent':
        return {
          bg: 'bg-rose-100 text-rose-800 border-rose-300',
          icon: 'AlertTriangle',
          label: 'Urgent Alert'
        };
      case 'Exam Alert':
        return {
          bg: 'bg-amber-100 text-amber-900 border-amber-300',
          icon: 'Sparkles',
          label: 'Exam Alert'
        };
      case 'Batch Announcement':
        return {
          bg: 'bg-indigo-100 text-indigo-900 border-indigo-300',
          icon: 'GraduationCap',
          label: 'Batch Announcement'
        };
      default:
        return {
          bg: 'bg-sky-100 text-sky-900 border-sky-300',
          icon: 'Megaphone',
          label: 'General Notice'
        };
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />

          {/* Drawer Container */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200"
            >
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-indigo-500/30 rounded-xl border border-indigo-400/30 text-amber-300 shadow-inner">
                    <Icon name="Megaphone" className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                      Notice Console
                      {unreadCount > 0 && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500 text-white shadow-xs">
                          {unreadCount} new
                        </span>
                      )}
                    </h2>
                    <p className="text-xs text-indigo-200/80">WBBSE Official Updates & Directives</p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="p-2 rounded-xl text-indigo-200 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label="Close notice drawer"
                >
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              {/* Action Bar & Tabs */}
              <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <div className="flex items-center space-x-1 bg-slate-200/80 p-1 rounded-xl text-xs font-medium text-slate-600">
                  <button
                    onClick={() => setActiveTab('ALL')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTab === 'ALL'
                        ? 'bg-white text-indigo-950 font-bold shadow-xs'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    All ({activeNotices.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('UNREAD')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTab === 'UNREAD'
                        ? 'bg-white text-indigo-950 font-bold shadow-xs'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                  <button
                    onClick={() => setActiveTab('URGENT')}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTab === 'URGENT'
                        ? 'bg-white text-indigo-950 font-bold shadow-xs'
                        : 'hover:text-slate-900'
                    }`}
                  >
                    Alerts
                  </button>
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={onMarkAllAsRead}
                    className="flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1.5 rounded-lg transition-colors border border-indigo-200/60"
                  >
                    <Icon name="CheckCheck" className="w-3.5 h-3.5" />
                    Mark Read
                  </button>
                )}
              </div>

              {/* Notice List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                {filteredNotices.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-400 mb-4 shadow-sm">
                      <Icon name="BellOff" className="w-8 h-8" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-700 mb-1">
                      {activeTab === 'UNREAD' ? 'No unread announcements' : 'No notices published yet'}
                    </h3>
                    <p className="text-xs text-slate-500 max-w-xs">
                      {activeTab === 'UNREAD'
                        ? 'You have viewed all published announcements and study alerts.'
                        : 'Admin announcements and exam directives will appear here.'}
                    </p>
                  </div>
                ) : (
                  filteredNotices.map((notice) => {
                    const isRead = readNoticeIds.includes(notice.id);
                    const badge = getCategoryBadge(notice.category);

                    return (
                      <motion.div
                        key={notice.id}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => {
                          if (!isRead) onMarkAsRead(notice.id);
                        }}
                        className={`group relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                          !isRead
                            ? 'bg-white border-indigo-300 shadow-md ring-1 ring-indigo-400/20'
                            : 'bg-white/80 border-slate-200 shadow-xs hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        {/* Unread Pulsing Indicator Dot */}
                        {!isRead && (
                          <span className="absolute top-4 right-4 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                          </span>
                        )}

                        {/* Top Badges Header */}
                        <div className="flex items-center gap-2 mb-2 pr-6 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${badge.bg}`}
                          >
                            <Icon name={badge.icon} className="w-3 h-3" />
                            {badge.label}
                          </span>

                          {notice.targetBatch && notice.targetBatch !== 'All Students' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              <Icon name="User" className="w-2.5 h-2.5" />
                              {notice.targetBatch}
                            </span>
                          )}

                          <span className="text-[11px] font-medium text-slate-400 ml-auto">
                            {notice.createdAt}
                          </span>
                        </div>

                        {/* Notice Title */}
                        <h3 className={`text-sm font-bold mb-1.5 leading-snug ${!isRead ? 'text-slate-900' : 'text-slate-800'}`}>
                          {notice.title}
                        </h3>

                        {/* Notice Content */}
                        <div className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap font-normal mb-3">
                          {notice.content}
                        </div>

                        {/* Optional Image Banner Attachment */}
                        {notice.imageUrl && (
                          <div className="mb-3 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative group/img">
                            <img
                              src={notice.imageUrl}
                              alt={notice.title}
                              className="w-full max-h-48 object-cover group-hover/img:scale-[1.02] transition-transform duration-300"
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedImage(notice.imageUrl || null);
                              }}
                              className="absolute bottom-2 right-2 p-1.5 bg-slate-900/80 text-white rounded-lg text-xs font-medium flex items-center gap-1 backdrop-blur-xs opacity-90 hover:opacity-100 transition-opacity"
                            >
                              <Icon name="Eye" className="w-3.5 h-3.5" />
                              Preview
                            </button>
                          </div>
                        )}

                        {/* Optional Link / Attachment */}
                        {notice.attachmentUrl && (
                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                            <a
                              href={notice.attachmentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                            >
                              <Icon name="ExternalLink" className="w-3.5 h-3.5" />
                              {notice.attachmentName || 'View Attachment / Document'}
                            </a>
                          </div>
                        )}
                      </motion.div>
                    );
                  })
                )}
              </div>

              {/* Drawer Footer */}
              <div className="p-3 bg-slate-100 border-t border-slate-200 text-center text-[11px] text-slate-500">
                Intellect IQ • Official Madhyamik Examination Portal
              </div>
            </motion.div>
          </div>

          {/* Fullscreen Image Lightbox Modal */}
          {expandedImage && (
            <div className="fixed inset-0 z-60 bg-slate-950/90 flex items-center justify-center p-4">
              <div className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center">
                <button
                  onClick={() => setExpandedImage(null)}
                  className="absolute -top-12 right-0 p-2 bg-white/10 text-white hover:bg-white/20 rounded-full transition-colors"
                >
                  <Icon name="X" className="w-6 h-6" />
                </button>
                <img
                  src={expandedImage}
                  alt="Full Notice View"
                  className="max-w-full max-h-[85vh] object-contain rounded-2xl border border-white/20 shadow-2xl"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
