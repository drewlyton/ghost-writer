#!/usr/bin/env node

import { Command } from 'commander';
import { config } from 'dotenv';
import * as commands from './commands/posts.js';

config();

const program = new Command();

program
  .name('ghost-writer')
  .description('CLI wrapper around Ghost Admin API for AI agent workflows')
  .version('1.0.0');

const posts = new Command('posts');
posts.description('Manage posts');

posts
  .command('list')
  .description('List posts from Ghost')
  .option('-l, --limit <number>', 'Maximum number of posts', '15')
  .action(commands.list);

posts
  .command('get')
  .description('Fetch a post by slug and save as Markdown')
  .requiredOption('-s, --slug <slug>', 'Post slug')
  .requiredOption('-f, --filename <file>', 'Output file path')
  .action(commands.get);

posts
  .command('push')
  .description('Push a Markdown file to Ghost as a post')
  .requiredOption('-f, --filename <file>', 'Markdown file path')
  .option('-s, --slug <slug>', 'Post slug (auto-generated from filename if omitted)')
  .action(commands.push);

program.addCommand(posts);

program.parse();