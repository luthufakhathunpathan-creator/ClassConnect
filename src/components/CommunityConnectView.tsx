import React, { useState } from 'react';
import {
  MessageSquare,
  Flag,
  ExternalLink,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUBJECT_OPTIONS } from '../lib/demoData';
import type { CommunityPost } from '../types';

function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function CommunityConnectView() {
  const { communityPosts, createCommunityPost, addCommunityReply, reportCommunityPost } = useApp();

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [kindFilter, setKindFilter] = useState<'all' | CommunityPost['kind']>('all');
  const [showCompose, setShowCompose] = useState(false);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Physics');
  const [kind, setKind] = useState<CommunityPost['kind']>('doubt');
  const [body, setBody] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportNotice, setReportNotice] = useState('');

  const filtered = communityPosts.filter((p) => {
    if (subjectFilter !== 'All' && p.subject !== subjectFilter) return false;
    if (kindFilter !== 'all' && p.kind !== kindFilter) return false;
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    await createCommunityPost({
      subject,
      kind,
      title,
      body,
      resourceUrl: resourceUrl.trim() && isSafeHttpUrl(resourceUrl.trim()) ? resourceUrl.trim() : undefined,
    });
    setTitle('');
    setBody('');
    setResourceUrl('');
    setShowCompose(false);
  };

  const handleReply = async (postId: string) => {
    const text = replyDrafts[postId]?.trim();
    if (!text) return;
    await addCommunityReply(postId, text);
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPostId || !reportReason.trim()) return;
    await reportCommunityPost(reportingPostId, reportReason);
    setReportingPostId(null);
    setReportReason('');
    setReportNotice('Report logged for moderation review.');
    setTimeout(() => setReportNotice(''), 3500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            Community Connect
          </h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Subject-wise discussions, shared doubts, and peer-recommended learning resources.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCompose((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Post
        </button>
      </div>

      {reportNotice && (
        <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF]">
          {reportNotice}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-[#E2E8F0]/60 rounded-lg">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'doubt', label: 'Doubts' },
              { id: 'discussion', label: 'Discussions' },
              { id: 'resource', label: 'Resources' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setKindFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                kindFilter === f.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium text-[#0F172A]"
        >
          <option value="All">All Subjects</option>
          {SUBJECT_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {showCompose && (
        <form onSubmit={handleCreate} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#0F172A]">Share with Peers</h3>
            <button type="button" onClick={() => setShowCompose(false)} className="text-[#64748B] hover:text-[#0F172A] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as CommunityPost['kind'])}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
            >
              <option value="doubt">Doubt</option>
              <option value="discussion">Discussion</option>
              <option value="resource">Learning Resource</option>
            </select>
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Clear title"
            required
            className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            placeholder="Explain your question, insight, or study tip..."
            required
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
          />
          {kind === 'resource' && (
            <input
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              placeholder="Optional resource URL (https://...)"
              className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
          )}
          <div className="flex gap-2.5">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium cursor-pointer">
              Publish Post
            </button>
            <button type="button" onClick={() => setShowCompose(false)} className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#475569] cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Feed */}
      <div className="space-y-4">
        {filtered.map((post) => (
          <article key={post.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#64748B]">
                  {post.subject} · {post.kind === 'doubt' ? 'Doubt' : post.kind === 'resource' ? 'Resource' : 'Discussion'} ·{' '}
                  {post.authorName} ({post.authorRole})
                  {post.isSample ? ' · Sample Data' : ''}
                  {post.status === 'flagged' ? ' · Flagged for Review' : ''}
                </p>
                <h3 className="font-display font-semibold text-lg text-[#0F172A] mt-1">{post.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setReportingPostId(post.id)}
                className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#DC2626] shrink-0 cursor-pointer"
                title="Report content"
              >
                <Flag className="w-3.5 h-3.5" /> Report
              </button>
            </div>

            <p className="text-sm text-[#334155] leading-relaxed">{post.body}</p>

            {post.resourceUrl && isSafeHttpUrl(post.resourceUrl) && (
              <a
                href={post.resourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open shared resource
              </a>
            )}

            {/* Replies */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
              <div className="text-xs text-[#64748B] flex items-center gap-1.5 tabular-nums">
                <MessageSquare className="w-3.5 h-3.5" />
                {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
              </div>

              {post.replies.map((r) => (
                <div key={r.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="text-xs font-medium text-[#0F172A]">
                    {r.authorName} <span className="font-normal text-[#64748B]">· {r.authorRole}</span>
                  </p>
                  <p className="text-sm text-[#334155] mt-1 leading-relaxed">{r.body}</p>
                </div>
              ))}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDrafts[post.id] || ''}
                  onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                  placeholder="Write a helpful reply..."
                  className="flex-1 px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => handleReply(post.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Reply
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Report Modal */}
      {reportingPostId && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4">
          <form onSubmit={handleReportSubmit} className="bg-white border border-[#E2E8F0] rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h4 className="font-display font-semibold text-base text-[#0F172A]">Report Content for Moderation</h4>
            <p className="text-xs text-[#64748B]">Help keep ClassConnect constructive and respectful.</p>
            <textarea
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={3}
              required
              placeholder="Briefly describe the issue..."
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingPostId(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#475569] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
