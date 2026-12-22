import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge must know Equora's custom type scale; otherwise `text-label` is mistaken for a colour and is
 * silently dropped whenever a colour class (`text-fg-secondary`) is also present.
 */
export const TYPE_SCALE = ['display-xl', 'display-l', 'heading-xl', 'heading-l', 'heading-m', 'heading-s', 'body-l', 'body', 'body-sm', 'caption', 'label', 'micro'] as const;

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: { 'font-size': [{ text: [...TYPE_SCALE] }] },
    theme: { radius: ['xs', 'sm', 'md', 'lg', 'xl', 'pill'] },
  },
});

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
