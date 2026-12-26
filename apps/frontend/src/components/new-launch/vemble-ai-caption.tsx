'use client';

import React, { FC, useCallback, useEffect, useState } from 'react';
import clsx from 'clsx';
import copy from 'copy-to-clipboard';
import { useShallow } from 'zustand/react/shallow';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';

type CaptionLang = 'darija-latin' | 'darija-arabic' | 'french' | 'arabic-msa';

interface BrandVoiceState {
  brandName: string;
  tone: string;
  deliveryNote: string;
  ctaStyle: string;
  forbiddenWords: string;
}

const DEFAULT_VOICE: BrandVoiceState = {
  brandName: '',
  tone: 'Warm, direct social-commerce',
  deliveryNote: 'Livraison 58 wilayas · Paiement à la livraison (COD)',
  ctaStyle: 'DM "PRIX" ou commente pour commander',
  forbiddenWords: '',
};

const LANGUAGES: { id: CaptionLang; label: string; dir?: 'rtl' | 'ltr' }[] = [
  { id: 'darija-latin', label: 'Darija (Latin + FR)', dir: 'ltr' },
  { id: 'darija-arabic', label: 'الدارجة (عربي)', dir: 'rtl' },
  { id: 'french', label: 'Français', dir: 'ltr' },
  { id: 'arabic-msa', label: 'العربية', dir: 'rtl' },
];

export const VembleAiCaption: FC<{ existingPostId?: string }> = ({
  existingPostId,
}) => {
  const fetch = useFetch();
  const toaster = useToaster();

  const {
    current,
    global,
    internal,
    setGlobalValue,
    setInternalValue,
    selectedIntegrations,
  } = useLaunchStore(
    useShallow((state) => ({
      current: state.current,
      global: state.global,
      internal: state.internal,
      setGlobalValue: state.setGlobalValue,
      setInternalValue: state.setInternalValue,
      selectedIntegrations: state.selectedIntegrations,
    }))
  );

  const [open, setOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [language, setLanguage] = useState<CaptionLang>('darija-latin');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [savingVoice, setSavingVoice] = useState(false);
  const [credits, setCredits] = useState<{
    used: number;
    limit: number;
    remaining: number;
  } | null>(null);
  const [brandVoice, setBrandVoice] = useState<BrandVoiceState>(DEFAULT_VOICE);
  const [result, setResult] = useState<{
    caption: string;
    html: string;
    mode: 'live' | 'demo';
  } | null>(null);
  const [approvalUrl, setApprovalUrl] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/posts/ai-caption/status');
      if (!res.ok) return;
      const data = await res.json();
      setCredits({
        used: Number(data.used || 0),
        limit: Number(data.limit || 200),
        remaining: Number(data.remaining ?? 200),
      });
      if (data.brandVoice) {
        setBrandVoice({ ...DEFAULT_VOICE, ...data.brandVoice });
      }
    } catch {
      // ignore transient errors
    }
  }, [fetch]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const currentItems =
    current !== 'global'
      ? internal.find((i) => i.integration.id === current)?.integrationValue ||
        global
      : global;

  const activePlatform =
    current !== 'global'
      ? internal.find((i) => i.integration.id === current)?.integration
          .identifier
      : selectedIntegrations[0]?.integration?.identifier;

  const applyHtmlToEditor = useCallback(
    (html: string, mode: 'replace' | 'append') => {
      const base = currentItems?.[0] || {
        id: makeId(10),
        delay: 0,
        media: [],
        content: '',
      };
      const existingContent = base.content?.trim() || '';
      const nextContent =
        mode === 'append' && existingContent && existingContent !== '<p></p>'
          ? `${existingContent}${html}`
          : html;

      const updated = [
        {
          id: makeId(10),
          delay: base.delay || 0,
          media: base.media || [],
          content: nextContent,
        },
        ...(currentItems?.slice(1) || []),
      ];

      if (current !== 'global' && internal.some((i) => i.integration.id === current)) {
        setInternalValue(current, updated);
      } else {
        setGlobalValue(updated);
      }
      toaster.show(
        mode === 'append' ? 'Caption appended' : 'Caption inserted into post',
        'success'
      );
    },
    [current, currentItems, internal, setGlobalValue, setInternalValue, toaster]
  );

  const handleGenerate = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/posts/ai-caption', {
        method: 'POST',
        body: JSON.stringify({
          language,
          topic: topic.trim() || undefined,
          draftText: currentItems?.[0]?.content || undefined,
          platform: activePlatform,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toaster.show(data?.message || 'Could not generate caption', 'warning');
        return;
      }
      setResult({
        caption: data.caption,
        html: data.html,
        mode: data.mode,
      });
      setCredits({
        used: data.used,
        limit: data.limit,
        remaining: data.remaining,
      });
    } catch {
      toaster.show('AI caption request failed', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVoice = async () => {
    if (savingVoice) return;
    setSavingVoice(true);
    try {
      const res = await fetch('/posts/brand-voice', {
        method: 'PUT',
        body: JSON.stringify(brandVoice),
      });
      const data = await res.json();
      if (!res.ok) {
        toaster.show(data?.message || 'Could not save brand voice', 'warning');
        return;
      }
      if (data.brandVoice) {
        setBrandVoice({ ...DEFAULT_VOICE, ...data.brandVoice });
      }
      toaster.show('Brand voice saved', 'success');
    } catch {
      toaster.show('Could not save brand voice', 'warning');
    } finally {
      setSavingVoice(false);
    }
  };

  const handleCopyApprovalLink = async () => {
    if (!existingPostId) return;
    try {
      const res = await fetch(`/posts/${existingPostId}/approval-link`);
      const data = await res.json();
      if (!res.ok || !data?.clientPath) {
        toaster.show('Could not create approval link', 'warning');
        return;
      }
      const fullClient = `${window.location.origin}${data.clientPath}`;
      copy(fullClient);
      setApprovalUrl(`${window.location.origin}${data.path}`);
      toaster.show('Client approval link copied', 'success');
    } catch {
      toaster.show('Could not create approval link', 'warning');
    }
  };

  const activeDir = LANGUAGES.find((l) => l.id === language)?.dir || 'ltr';

  return (
    <div className="flex flex-col gap-[8px]">
      <div className="flex flex-wrap items-center gap-[8px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={clsx(
            'inline-flex items-center gap-[6px] h-[34px] px-[14px] rounded-full text-[13px] font-[600] border transition-all',
            open
              ? 'bg-btnPrimary text-white dark:text-[#161514] border-transparent'
              : 'bg-newBgColorInner text-newTextColor border-newTableBorder hover:bg-boxHover'
          )}
        >
          <span>✨ AI Caption</span>
          {credits && (
            <span className="tabular-nums opacity-80 text-[12px]">
              ({credits.remaining}/{credits.limit})
            </span>
          )}
        </button>

        {existingPostId && (
          <div className="inline-flex items-center gap-[4px]">
            <button
              type="button"
              onClick={handleCopyApprovalLink}
              className="inline-flex items-center gap-[6px] h-[34px] px-[14px] rounded-full text-[13px] font-[600] bg-btnSimple text-btnText border border-newTableBorder hover:bg-boxHover transition-all"
            >
              Client Approval Link
            </button>
            {approvalUrl && (
              <a
                href={approvalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center w-[34px] h-[34px] rounded-full text-[13px] bg-newBgColorInner text-newTextColor border border-newTableBorder hover:bg-boxHover transition-all"
                title="Open preview"
              >
                ↗
              </a>
            )}
          </div>
        )}
      </div>

      {open && (
        <div className="flex flex-col gap-[12px] p-[14px] rounded-[16px] bg-newBgColorInner border border-newTableBorder">
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <div
              role="tablist"
              aria-label="Caption language"
              className="flex flex-wrap gap-[4px] p-[3px] rounded-full border border-newTableBorder bg-newBgColor"
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  role="tab"
                  aria-selected={language === lang.id}
                  onClick={() => setLanguage(lang.id)}
                  className={clsx(
                    'px-[12px] h-[30px] rounded-full text-[12px] font-[600] transition-all',
                    language === lang.id
                      ? 'bg-btnPrimary text-white dark:text-[#161514]'
                      : 'text-textItemBlur hover:text-newTextColor'
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setVoiceOpen((v) => !v)}
              className="px-[12px] h-[30px] rounded-full text-[12px] font-[600] bg-btnSimple text-btnText border border-newTableBorder hover:bg-boxHover transition-all"
            >
              {voiceOpen ? 'Hide Brand Voice' : 'Brand Voice'}
            </button>
          </div>

          {voiceOpen && (
            <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[8px] p-[12px] rounded-[12px] bg-newBgColor border border-newTableBorder">
              <input
                type="text"
                value={brandVoice.brandName}
                onChange={(e) =>
                  setBrandVoice((v) => ({ ...v, brandName: e.target.value }))
                }
                placeholder="Shop / Brand name"
                className="h-[36px] px-[12px] rounded-full bg-newBgColorInner border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
              />
              <input
                type="text"
                value={brandVoice.tone}
                onChange={(e) =>
                  setBrandVoice((v) => ({ ...v, tone: e.target.value }))
                }
                placeholder="Tone (e.g. Warm, direct)"
                className="h-[36px] px-[12px] rounded-full bg-newBgColorInner border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
              />
              <input
                type="text"
                value={brandVoice.deliveryNote}
                onChange={(e) =>
                  setBrandVoice((v) => ({ ...v, deliveryNote: e.target.value }))
                }
                placeholder="Delivery / COD note"
                className="h-[36px] px-[12px] rounded-full bg-newBgColorInner border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
              />
              <input
                type="text"
                value={brandVoice.ctaStyle}
                onChange={(e) =>
                  setBrandVoice((v) => ({ ...v, ctaStyle: e.target.value }))
                }
                placeholder="CTA style (e.g. DM PRIX)"
                className="h-[36px] px-[12px] rounded-full bg-newBgColorInner border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
              />
              <input
                type="text"
                value={brandVoice.forbiddenWords}
                onChange={(e) =>
                  setBrandVoice((v) => ({
                    ...v,
                    forbiddenWords: e.target.value,
                  }))
                }
                placeholder="Forbidden words (comma separated)"
                className="h-[36px] px-[12px] rounded-full bg-newBgColorInner border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
              />
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleSaveVoice}
                  disabled={savingVoice}
                  className="h-[36px] px-[16px] rounded-full text-[13px] font-[600] bg-btnPrimary text-white dark:text-[#161514] hover:opacity-90 disabled:opacity-60"
                >
                  {savingVoice ? 'Saving...' : 'Save Voice'}
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-[8px] mobile:flex-col">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleGenerate();
                }
              }}
              placeholder="What are you posting? (e.g. Veste matelassée hiver, livraison 58 wilayas)"
              className="flex-1 h-[38px] px-[14px] rounded-full bg-newBgColor border border-newTableBorder text-[13px] outline-none focus:border-btnPrimary"
            />
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || (credits !== null && credits.remaining <= 0)}
              className="h-[38px] px-[18px] rounded-full text-[13px] font-[600] bg-btnPrimary text-white dark:text-[#161514] hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? 'Generating...' : 'Generate'}
            </button>
          </div>

          {result && (
            <div className="flex flex-col gap-[10px] p-[12px] rounded-[12px] bg-newBgColor border border-newTableBorder">
              <div className="flex items-center justify-between gap-[8px] text-[11px] text-textItemBlur">
                <span>
                  {result.mode === 'demo'
                    ? 'Local Demo · 0 API cost'
                    : 'Live AI generated'}
                </span>
                {credits && (
                  <span className="tabular-nums">
                    {credits.remaining} / {credits.limit} captions left this
                    month
                  </span>
                )}
              </div>
              <pre
                dir={activeDir}
                className="whitespace-pre-wrap font-sans text-[13px] leading-[1.5] text-newTextColor m-0"
              >
                {result.caption}
              </pre>
              <div className="flex items-center justify-end gap-[8px]">
                <button
                  type="button"
                  onClick={() => applyHtmlToEditor(result.html, 'append')}
                  className="h-[34px] px-[14px] rounded-full text-[12px] font-[600] bg-btnSimple text-btnText border border-newTableBorder hover:bg-boxHover"
                >
                  Append
                </button>
                <button
                  type="button"
                  onClick={() => applyHtmlToEditor(result.html, 'replace')}
                  className="h-[34px] px-[16px] rounded-full text-[12px] font-[600] bg-btnPrimary text-white dark:text-[#161514] hover:opacity-90"
                >
                  Use Caption
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
