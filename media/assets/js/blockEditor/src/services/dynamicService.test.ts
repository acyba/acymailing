import { describe, expect, it } from 'vitest';

import { buildShortcode, findIntegration, parseShortcode, PluginIntegration } from './dynamicService';

describe('parseShortcode', () => {
  it('reads the plugin id of the first tag', () => {
    expect(parseShortcode('{post:3-7|display:title}').pluginId).toBe('post');
    expect(parseShortcode('{autoarticle:5|type:cat}').pluginId).toBe('autoarticle');
    expect(parseShortcode('{article_tags:12}').pluginId).toBe('article_tags');
    expect(parseShortcode('').pluginId).toBeUndefined();
  });

  it('keeps every id of a grouped tag', () => {
    const parsed = parseShortcode('{post:3-7|display:title|format:TOP_IMG}');
    expect(parsed.ids).toEqual(['3', '7']);
    expect(parsed.values).toEqual({ display: 'title' });
    expect(parsed.format).toBe('TOP_IMG');
  });

  it('merges the ids of repeated individual tags', () => {
    expect(parseShortcode('{post:3|display:title}{post:7|display:title}').ids).toEqual(['3', '7']);
  });

  // getCategoryListing only highlights the saved rows when the id part holds a "-"
  it('round-trips a grouped tag with WYSID trailing separator', () => {
    const parsed = parseShortcode('{post:3-7-|display:title}');
    expect(parsed.ids).toEqual(['3', '7']);
    expect(buildShortcode(parsed.pluginId!, 'grouped', parsed.ids, parsed.values)).toBe('{post:3-7-|display:title}');
  });

  it('writes a single grouped id the way WYSID does', () => {
    expect(buildShortcode('autopost', 'grouped', ['5'], {})).toBe('{autopost:5-}');
    expect(buildShortcode('lastwoocommerce', 'grouped', [], { display: 'title' })).toBe('{lastwoocommerce:|display:title}');
  });

  // Dropping it would silently stop the alternating layout of an imported block
  it('carries a valueless flag through the round-trip', () => {
    const parsed = parseShortcode('{autoarticle:3-5|display:title|alternate|format:TOP_LEFT}');
    expect(parsed.flags).toEqual(['alternate']);
    expect(parsed.values).toEqual({ display: 'title' });
    expect(buildShortcode(parsed.pluginId!, 'grouped', parsed.ids, { display: 'title', format: 'TOP_LEFT' }, parsed.flags))
      .toBe('{autoarticle:3-5-|display:title|format:TOP_LEFT|alternate}');
  });

  it('has no flags when there are none', () => {
    expect(parseShortcode('{post:3|display:title}').flags).toEqual([]);
  });
});

describe('findIntegration', () => {
  const plugins = [
    { name: 'Articles', plugin: 'plgAcymArticle', icon: '', icontype: 'raw' },
    { name: 'Posts', plugin: 'plgAcymPost', icon: '', icontype: 'raw' },
  ] as PluginIntegration[];

  it('matches on the class, whatever the label says', () => {
    expect(findIntegration(plugins, { plugin: 'plgAcymPost', pluginName: 'Articles' })?.name).toBe('Posts');
  });

  it('falls back to the label for documents saved without the class', () => {
    expect(findIntegration(plugins, { pluginName: 'Articles' })?.plugin).toBe('plgAcymArticle');
    expect(findIntegration(plugins, { pluginName: 'plgAcymPost' })?.name).toBe('Posts');
    expect(findIntegration(plugins, { pluginName: 'Artikel' })).toBeUndefined();
    expect(findIntegration(plugins, {})).toBeUndefined();
  });
});
