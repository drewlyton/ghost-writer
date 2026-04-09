import TurndownService from 'turndown';
import { marked } from 'marked';

const td = new TurndownService();

export function htmlToMd(html: string): string {
  return td.turndown(html);
}

export function mdToHtml(markdown: string): string {
  return marked.parse(markdown) as string;
}