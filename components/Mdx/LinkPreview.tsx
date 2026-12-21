/* eslint-disable @next/next/no-img-element */
'use client';

import useSWR from 'swr';
import { useState } from 'react';
import { GlobeIcon, LoadingIcon } from '@/public/icons';

interface LinkData {
  title: string;
  description?: string;
  image?: string;
  favicon?: string;
}

async function fetcher(url: string): Promise<LinkData | null> {
  const response = await fetch(url);
  return response.ok ? response.json() : null;
}

const LinkPreview = ({ url }: { url: string }) => {
  const [failedImage, setFailedImage] = useState<string>();
  const [failedFavicon, setFailedFavicon] = useState<string>();
  const { data, error, isLoading } = useSWR<LinkData | null>(
    `/api/og?url=${encodeURIComponent(url)}`,
    fetcher,
    {
      revalidateIfStale: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  if (isLoading) return <Loading />;

  if (error || !data || !data.title)
    return (
      <LinkContainer url={url}>
        <div className="flex items-center break-all px-4 py-3 text-sm font-normal text-slate-700">
          <GlobeIcon className="mr-1.5 h-4 w-4 flex-shrink-0 fill-slate-400" />
          {url}
        </div>
      </LinkContainer>
    );

  return (
    <LinkContainer url={url}>
      <div className="flex-1 overflow-hidden px-4 py-3 font-normal">
        <div className="mb-1.5 line-clamp-2 h-10 text-sm font-semibold text-slate-900 sm:line-clamp-1 sm:h-auto md:text-base">
          {data.title}
        </div>
        <div className="mb-1.5 hidden h-10 text-sm text-slate-500 sm:line-clamp-2">
          {data.description}
        </div>
        <div className="flex items-center">
          {data.favicon && data.favicon !== failedFavicon ? (
            <img
              src={data.favicon}
              alt="logo"
              className="!m-0 h-4 w-4"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFailedFavicon(data.favicon)}
            />
          ) : (
            <GlobeIcon className="h-4 w-4 fill-slate-400" />
          )}
          <div className="ml-1.5 line-clamp-1 flex-1 text-xs text-slate-700">{url}</div>
        </div>
      </div>
      {data.image && data.image !== failedImage && (
        <div className="relative w-[120px] border-l border-slate-200 sm:w-[200px]">
          <div className="absolute inset-0">
            <img
              src={data.image}
              alt={data.title}
              className="!m-0 h-full w-full object-cover"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFailedImage(data.image)}
            />
          </div>
        </div>
      )}
    </LinkContainer>
  );
};

export default LinkPreview;

const LinkContainer = ({ url, children }: { url: string; children: React.ReactNode }) => {
  return (
    <div className="my-5 lg:my-6">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex overflow-hidden rounded border border-slate-200 no-underline transition-colors hover:bg-slate-100"
      >
        {children}
      </a>
    </div>
  );
};

const Loading = () => {
  return (
    <div className="my-5 flex h-[88px] w-full items-center justify-center space-x-2 rounded border border-slate-200 sm:h-[116px] lg:my-6">
      <div aria-label="loading" role="status">
        <LoadingIcon className="h-4 w-4 stroke-slate-500 motion-safe:animate-spin" />
      </div>
      <span className="text-xs font-medium text-slate-500">Loading...</span>
    </div>
  );
};
