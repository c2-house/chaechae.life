'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';
import form from './ToolForms.module.css';

export default function CopyResultButton({
  text,
  label = '결과 복사',
}: {
  text: string;
  label?: string;
}) {
  const [feedback, setFeedback] = useState<{ text: string; message: string; failed: boolean }>();
  const current = feedback?.text === text ? feedback : undefined;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ text, message: '복사했어요.', failed: false });
    } catch {
      setFeedback({
        text,
        message: '복사 권한을 확인하거나 결과를 직접 선택해 복사해 주세요.',
        failed: true,
      });
    }
  }

  return (
    <div>
      <button className={form.button} type="button" onClick={copy}>
        <Copy size={16} aria-hidden="true" /> {label}
      </button>
      <p className={current?.failed ? form.error : form.status} role="status">
        {current?.message}
      </p>
    </div>
  );
}
