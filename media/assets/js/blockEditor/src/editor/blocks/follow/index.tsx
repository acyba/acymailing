import React, { CSSProperties } from 'react';
import { z } from 'zod';
import { COLOR_SCHEMA, PADDING_SCHEMA, getPadding, zBackground } from '../../../documents/blocks/helpers/zod';
import { getBackgroundStyle } from '../shared';
import BlockSection from '../BlockSection';

export const SOCIAL_NETWORKS = [
  'facebook',
  'x',
  'instagram',
  'linkedin',
  'pinterest',
  'youtube',
  'vimeo',
  'telegram',
  'wordpress',
] as const;

export type SocialNetworkType = (typeof SOCIAL_NETWORKS)[number];

// Single source of truth: label (UI), baseUrl (default href fallback), icon (filename in media/images/logo/).
const SOCIAL_NETWORKS_DATA: Record<SocialNetworkType, { label: string; baseUrl: string; icon: string }> = {
  facebook:  { label: 'Facebook',  baseUrl: 'https://facebook.com/',    icon: 'facebook.png' },
  x:         { label: 'X',         baseUrl: 'https://x.com/',           icon: 'x.png' },
  instagram: { label: 'Instagram', baseUrl: 'https://instagram.com/',   icon: 'instagram.png' },
  linkedin:  { label: 'LinkedIn',  baseUrl: 'https://linkedin.com/in/', icon: 'linkedin.png' },
  pinterest: { label: 'Pinterest', baseUrl: 'https://pinterest.com/',   icon: 'pinterest.png' },
  youtube:   { label: 'YouTube',   baseUrl: 'https://youtube.com/',     icon: 'youtube.png' },
  vimeo:     { label: 'Vimeo',     baseUrl: 'https://vimeo.com/',       icon: 'vimeo.png' },
  telegram:  { label: 'Telegram',  baseUrl: 'https://t.me/',            icon: 'telegram.png' },
  wordpress: { label: 'WordPress', baseUrl: 'https://wordpress.org/',   icon: 'wordpress.png' },
};

const NetworkEntrySchema = z.object({
  type: z.enum(SOCIAL_NETWORKS),
  url: z.string().optional().nullable(),
});

export const FollowPropsSchema = z.object({
  style: z
    .object({
      backgroundColor: COLOR_SCHEMA,
      padding: PADDING_SCHEMA,
      textAlign: z.enum(['left', 'center', 'right']).optional().nullable(),
      ...zBackground(),
    })
    .optional()
    .nullable(),
  props: z
    .object({
      networks: z.array(NetworkEntrySchema).optional().nullable(),
      iconSize: z.number().min(16).max(64).optional().nullable(),
      gap: z.number().min(0).max(32).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type FollowProps = z.infer<typeof FollowPropsSchema>;
export type NetworkEntry = z.infer<typeof NetworkEntrySchema>;

export const FollowPropsDefaults = {
  networks: [
    { type: 'facebook' as const, url: '' },
    { type: 'x' as const, url: '' },
    { type: 'instagram' as const, url: '' },
  ],
  iconSize: 32,
  gap: 8,
};

type FollowComponentProps = FollowProps & {
  mediaUrl?: string;
  socialIcons?: Record<string, string> | null;
  socialNames?: Record<string, string> | null;
};

// Only an icon imported by the user overrides the bundled one: the default configuration stores absolute URLs of the
// bundled logos, which break once the site changes domain, while mediaUrl is always current.
export function getCustomSocialIcon(socialIcons: Record<string, string> | null | undefined, network: string): string | null {
  const url = socialIcons?.[network];
  return url && !url.includes('/images/logo/') ? url : null;
}

export function getSocialIconSrc(network: SocialNetworkType, mediaUrl?: string, socialIcons?: Record<string, string> | null): string {
  const custom = getCustomSocialIcon(socialIcons, network);
  if (custom) return custom;
  return mediaUrl ? `${mediaUrl}images/logo/${SOCIAL_NETWORKS_DATA[network]?.icon ?? ''}` : '';
}

// The name typed on the configuration page wins: an icon replaced by Slack's must not be called Facebook in
// the panel, nor in the title / alt / fallback letter of the email
export function getSocialLabel(network: SocialNetworkType, socialNames?: Record<string, string> | null): string {
  return socialNames?.[network]?.trim() || SOCIAL_NETWORKS_DATA[network]?.label || network;
}

export function Follow({ style, props, mediaUrl, socialIcons, socialNames }: FollowComponentProps) {
  const networks = props?.networks ?? FollowPropsDefaults.networks;
  const iconSize = props?.iconSize ?? FollowPropsDefaults.iconSize;
  const gap = props?.gap ?? FollowPropsDefaults.gap;

  const wrapperStyle: CSSProperties = {
    backgroundColor: style?.backgroundColor ?? undefined,
    textAlign: style?.textAlign ?? 'center',
    padding: getPadding(style?.padding),
    ...getBackgroundStyle(style),
  };


  return (
    <BlockSection style={wrapperStyle}>
      <table cellPadding={0} cellSpacing={0} role="presentation" style={{ display: 'inline-table' }}>
        <tbody>
          <tr>
            {networks.map((network, index) => {
              const data = SOCIAL_NETWORKS_DATA[network.type];
              const label = getSocialLabel(network.type, socialNames);
              const href = network.url || data?.baseUrl || '#';
              const iconSrc = getSocialIconSrc(network.type, mediaUrl, socialIcons);

              return (
                <td
                  key={index}
                  style={{
                    paddingLeft: index > 0 ? gap : 0,
                  }}
                >
                  <a href={href} target="_blank" rel="noopener noreferrer" title={label} style={{ textDecoration: 'none' }}>
                    {iconSrc ? (
                      <img
                        src={iconSrc}
                        alt={label}
                        width={iconSize}
                        height={iconSize}
                        style={{ display: 'block', border: 'none' }}
                      />
                    ) : (
                      <span
                        style={{
                          display: 'inline-block',
                          width: iconSize,
                          height: iconSize,
                          lineHeight: `${iconSize}px`,
                          textAlign: 'center',
                          backgroundColor: '#999',
                          borderRadius: '50%',
                          color: '#fff',
                          fontSize: iconSize * 0.45,
                          fontWeight: 'bold',
                          fontFamily: 'Arial, sans-serif',
                        }}
                      >
                        {label.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </a>
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </BlockSection>
  );
}
