'use client';

import React, { FC, useState } from 'react';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { usePreviewComments } from '@gitroom/frontend/components/preview/preview.comments.context';

export const ClientApprovalCard: FC<{
  previewId: string;
  initialState: string;
  token?: string;
  canApprove?: boolean;
}> = ({ previewId, initialState, token, canApprove }) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const { mutate } = usePreviewComments();

  const [state, setState] = useState(initialState);
  const [clientName, setClientName] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState<'approve' | 'changes' | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const badgeText =
    state === 'PUBLISHED'
      ? 'Published'
      : state === 'QUEUE'
        ? 'Scheduled · Approved'
        : state === 'ERROR'
          ? 'Needs Attention'
          : 'Draft · Awaiting Approval';

  const badgeClass =
    state === 'PUBLISHED' || state === 'QUEUE'
      ? 'bg-[#c5ee5c] text-[#161514]'
      : state === 'ERROR'
        ? 'bg-red-500/15 text-red-500'
        : 'bg-amber-500/15 text-amber-600 dark:text-amber-400';

  const submitDecision = async (decision: 'approve' | 'changes') => {
    if (!token || loading) return;
    if (decision === 'changes' && !note.trim()) {
      toaster.show('Please add a short note on what to change.', 'warning');
      return;
    }
    setLoading(decision);
    setBanner(null);
    try {
      const res = await fetch(`/public/posts/${previewId}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          token,
          decision,
          clientName: clientName.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toaster.show(data?.message || 'Could not submit decision', 'warning');
        return;
      }
      setState(data.state);
      setNote('');
      setBanner(
        decision === 'approve'
          ? 'Approved! This post is now moved to the Scheduled queue.'
          : 'Change request sent! The post stays in Draft.'
      );
      if (mutate) {
        await mutate();
      }
    } catch {
      toaster.show('Could not submit decision', 'warning');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="bg-newBgColorInner border border-newTableBorder rounded-[16px] p-[20px] flex flex-col gap-[12px]">
      <div className="flex items-center justify-between gap-[8px] flex-wrap">
        <div className="text-[15px] font-[600] text-newTextColor">
          Client Approval
        </div>
        <span
          className={clsx(
            'inline-flex items-center px-[10px] py-[4px] rounded-full text-[12px] font-[600]',
            badgeClass
          )}
        >
          {badgeText}
        </span>
      </div>

      {banner && (
        <div className="p-[10px] rounded-[12px] bg-[#c5ee5c]/20 text-[13px] text-newTextColor border border-[#c5ee5c]/40">
          {banner}
        </div>
      )}

      {canApprove && token && state !== 'PUBLISHED' ? (
        <div className="flex flex-col gap-[10px]">
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Your name (optional — e.g. Client / Brand)"
            className="h-[38px] px-[14px] rounded-full bg-newBgColor border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Feedback or revision notes (required if requesting changes)"
            className="p-[12px] rounded-[12px] bg-newBgColor border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary resize-none"
          />
          <div className="flex gap-[8px] flex-wrap">
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => submitDecision('approve')}
              className="flex-1 min-w-[140px] h-[42px] px-[16px] rounded-full bg-btnPrimary text-white dark:text-[#161514] text-[13px] font-[600] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {loading === 'approve' ? 'Approving...' : '✓ Approve Post'}
            </button>
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => submitDecision('changes')}
              className="flex-1 min-w-[140px] h-[42px] px-[16px] rounded-full bg-btnSimple text-btnText border border-newTableBorder text-[13px] font-[600] hover:bg-boxHover disabled:opacity-50 transition-colors"
            >
              {loading === 'changes' ? 'Sending...' : 'Request Changes'}
            </button>
          </div>
        </div>
      ) : state === 'PUBLISHED' ? (
        <div className="text-[13px] text-textItemBlur">
          This post has already been published.
        </div>
      ) : (
        <div className="text-[13px] text-textItemBlur">
          Read-only preview. Ask the team for an approval link to approve or
          request changes.
        </div>
      )}
    </div>
  );
};
