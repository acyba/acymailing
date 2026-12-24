import { describe, expect, it } from 'vitest';

import '../../i18n/t';

import { PhpConfig } from '../../PhpConfigContext';
import { DEFAULT_GLOBAL_STYLES } from '../../documents/editor/globalStylesTypes';
import { EMAIL_CANVAS_WIDTH } from '../../documents/editor/emailDefaults';
import { MSO_RAW_ATTR } from '../blocks/vmlBackground';
import { TReaderDocument } from '../Reader/core';
import renderToStaticMarkup from './renderToStaticMarkup';

// One of every block type the Reader knows about. Adding a block type here is the point of the
// fixture: the snapshot then covers its markup, and so do the compatibility rules below.
const KITCHEN_SINK: TReaderDocument = {
  root: {
    type: 'EmailLayout',
    data: {
      backdropColor: '#F5F5F5',
      canvasColor: '#FFFFFF',
      textColor: '#262626',
      fontFamily: 'MODERN_SANS',
      backdropImage: 'https://example.org/backdrop.jpg',
      backgroundImage: 'https://example.org/canvas.jpg',
      childrenIds: [
        'heading',
        'text',
        'image',
        'button',
        'divider',
        'spacer',
        'columns',
        'container',
        'follow',
        'video',
        'html',
        'dynamic',
      ],
    },
  },
  heading: {
    type: 'Heading',
    data: {
      props: { text: 'Bonjour', level: 'h1' },
      style: { padding: { top: 16, bottom: 8, left: 24, right: 24 }, textAlign: 'left' },
    },
  },
  text: {
    type: 'Text',
    data: {
      props: { text: 'Un paragraphe avec un <a href="https://example.org">lien</a>.' },
      style: { padding: { top: 8, bottom: 16, left: 24, right: 24 } },
    },
  },
  image: {
    type: 'Image',
    data: {
      props: { url: 'https://example.org/logo.png', alt: 'Logo', width: 200, linkHref: 'https://example.org' },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 }, textAlign: 'center' },
    },
  },
  button: {
    type: 'Button',
    data: {
      props: {
        text: 'Voir en ligne',
        url: 'https://example.org',
        buttonStyle: 'rounded',
        size: 'medium',
        buttonBackgroundColor: '#1F6F6B',
        buttonTextColor: '#FFFFFF',
      },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 }, textAlign: 'center' },
    },
  },
  divider: {
    type: 'Divider',
    data: {
      props: { lineColor: '#CCCCCC', lineHeight: 1 },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 } },
    },
  },
  spacer: {
    type: 'Spacer',
    data: { props: { height: 24 } },
  },
  columns: {
    type: 'ColumnsContainer',
    data: {
      props: {
        htmlId: 'ancre-colonnes',
        columnsCount: 2,
        columnsGap: 16,
        contentAlignment: 'middle',
        columnStyles: [{ backgroundColor: '#EEF2F5', backgroundImage: 'https://example.org/col.jpg' }, null, null, null],
        columns: [
          { childrenIds: ['col-text'] },
          { childrenIds: ['col-image'] },
          { childrenIds: [] },
          { childrenIds: [] },
        ],
      },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 } },
    },
  },
  'col-text': {
    type: 'Text',
    data: { props: { text: 'Colonne de gauche' } },
  },
  'col-image': {
    type: 'Image',
    // Déclarée plus large que le canvas exprès (Word ignore max-width) : le bloc doit la ramener à la
    // largeur utile.
    data: { props: { url: 'https://example.org/photo.jpg', alt: 'Photo', width: 800 } },
  },
  container: {
    type: 'Container',
    data: {
      props: { htmlId: 'ancre-conteneur', childrenIds: ['container-text'] },
      style: {
        backgroundColor: '#EEEEEE',
        backgroundImage: 'https://example.org/container.jpg',
        padding: { top: 16, bottom: 16, left: 24, right: 24 },
      },
    },
  },
  'container-text': {
    type: 'Text',
    data: { props: { text: 'Contenu dans un conteneur' } },
  },
  follow: {
    type: 'Follow',
    data: {
      props: {
        networks: [
          { type: 'facebook', url: 'https://facebook.com/acymailing' },
          { type: 'x', url: 'https://x.com/acymailing' },
        ],
        iconSize: 32,
        gap: 8,
      },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 }, textAlign: 'center' },
    },
  },
  video: {
    type: 'Video',
    data: {
      props: { videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', thumbnailUrl: 'https://example.org/thumb.jpg' },
      style: { padding: { top: 16, bottom: 16, left: 24, right: 24 } },
    },
  },
  html: {
    type: 'Html',
    data: { props: { contents: '<p>Bloc HTML brut</p>' } },
  },
  dynamic: {
    type: 'DynamicContent',
    data: { props: { shortcode: '{joomlacontent:12}' } },
  },
};

const PHP_CONFIG: PhpConfig = {
  ajax: 'https://example.org/index.php?option=com_acym',
  mailId: 42,
  ctrl: 'mails',
  mediaUrl: 'https://example.org/media/com_acym/',
  testEmail: 'test@example.org',
  plugins: [],
};

// Same call the save path makes (`hooks/useSaveEmail.ts`), with fixed inputs so the output is
// deterministic. A Reader block that throws fails this module outright.
const html = renderToStaticMarkup(KITCHEN_SINK, {
  rootBlockId: 'root',
  globalStyles: DEFAULT_GLOBAL_STYLES,
  phpConfig: PHP_CONFIG,
});

describe('export du document', () => {
  it('correspond au HTML de référence', () => {
    // Un tag par ligne : le diff se lit ligne à ligne au lieu d'être un pavé de 8 Ko sur une seule.
    expect(html.replace(/></g, '>\n<')).toMatchSnapshot();
  });

  it('rend sans PhpConfigProvider', () => {
    // Le rendu d'export est une passe `react-dom/server` détachée : le contexte de l'appelant n'y
    // entre pas. Un bloc Reader qui appelle un hook qui `throw` fait tomber l'export — donc la
    // sauvegarde.
    expect(() =>
      renderToStaticMarkup(KITCHEN_SINK, { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES })
    ).not.toThrow();
  });
});

// Ce que le snapshot ne dit pas : *pourquoi* telle ou telle forme est là. Ces règles-ci le disent,
// et elles échouent avec un message lisible plutôt qu'un diff de 8 Ko. Chaque correctif de bloc ajoute
// sa règle ici, dans le même commit.
describe('règles de compatibilité clients mail', () => {
  const imgTags = html.match(/<img\b[^>]*>/g) ?? [];

  it('ne met pas de mise en page que les clients mail ignorent', () => {
    // Le placeholder `DynamicContent` de l'éditeur est en flex : s'il se retrouvait câblé dans
    // READER_DICTIONARY à la place de `DynamicContentReader`, c'est ici que ça se verrait.
    expect(html).not.toMatch(/display:\s*(flex|grid)/);
    expect(html).not.toMatch(/position:\s*(absolute|fixed|sticky)/);
  });

  it('structure le canvas en tableau', () => {
    expect(html).toContain('<table id="acym-email-canvas"');
  });

  it("conserve l'id sur lequel se branche le correctif de largeur Outlook", () => {
    // `MailerHelper::finalizeHtmlStructure()` injecte `<!--[if mso]>#acym-email-canvas{width:580px}`.
    // Emogrifier supprime les classes après inlining, donc seul l'id survit : le renommer ici casse
    // la largeur sur Outlook desktop sans qu'aucun test PHP ne bronche.
    expect(html).toContain('id="acym-email-canvas"');
  });

  it("conserve l'id HTML saisi sur un conteneur", () => {
    // `ContainerReader` doit transmettre `props` à `BaseContainer` : l'id HTML est la seule ancre pour
    // un lien interne à l'email.
    expect(html).toContain('id="ancre-conteneur"');
    expect(html).toContain('id="ancre-colonnes"');
  });

  it('conserve le ghost padding MSO du bouton', () => {
    // Outlook ignore le padding d'un <a> ; sans ces commentaires conditionnels le bouton se réduit
    // à son texte. Un « nettoyage » du dangerouslySetInnerHTML les ferait disparaître en silence.
    expect(html).toContain('<!--[if mso]>');
    // La hauteur est portée par le <i> fantôme et le texte remonté de la moitié pour rester centré
    // dedans : sans cette paire, Word laisse le texte en bas et la boîte mord le bloc suivant.
    // Les deux valeurs sont en points — sans unité, Word n'en fait rien de fiable.
    const ghost = html.match(/mso-text-raise:(\d+)pt" hidden/)?.[1];
    const raised = html.match(/<span class="acym-button-label" style="mso-text-raise:(\d+)pt">/)?.[1];
    expect(ghost).toBeDefined();
    expect(Number(ghost)).toBe(Number(raised) * 2);
  });

  it('embarque les styles globaux dans le HTML sauvegardé', () => {
    // Sans la feuille de `generateStylesheet()`, le body part sans les polices, les couleurs de liens
    // ni le CSS personnalisé.
    expect(html).toMatch(/<style>[\s\S]*\bp \{[\s\S]*<\/style>/);
  });

  it('donne un texte alternatif à chaque image', () => {
    expect(imgTags.length).toBeGreaterThan(0);
    expect(imgTags.filter((tag) => !/\balt=/.test(tag))).toEqual([]);
  });

  it('donne un attribut width à chaque image', () => {
    // Word ignore max-width : sans attribut, une image plus large que le canvas explose la mise en
    // page Outlook. (Un bloc Image sans largeur choisie reste possible côté utilisateur — la règle
    // couvre le markup que les blocs émettent d'eux-mêmes, miniature Video incluse.)
    expect(imgTags.filter((tag) => !/\bwidth=/.test(tag))).toEqual([]);
  });

  it("n'embarque aucun script", () => {
    expect(html).not.toContain('<script');
  });

  it('rend le séparateur sans <hr>', () => {
    // Outlook impose ses propres marges au <hr> ; le Divider dessine un border-top sur un td.
    expect(html).not.toContain('<hr');
  });

  it("rend l'espaceur en tableau, jamais en div vide", () => {
    // Le moteur Word écrase les div vides ; le Spacer passe par un td avec attribut height.
    expect(html).not.toMatch(/<div style="height:\d+px"><\/div>/);
    expect(html).toMatch(/<td height="\d+"/);
  });

  it('rend chaque image en display:block (pas d’espace fantôme)', () => {
    expect(imgTags.filter((tag) => /display:\s*inline-block/.test(tag))).toEqual([]);
  });

  it('peint le fond du mail sur une table porteuse de bgcolor, pas sur un div', () => {
    // Le moteur Word ne peint pas le fond d'un <div> pleine largeur.
    expect(html).toMatch(/<table[^>]*class="acym-email-wrapper"[^>]*bgcolor="/);
    expect(html).not.toMatch(/<div[^>]*class="acym-email-wrapper"/);
  });

  it('peint les fonds de conteneur en VML, jamais les surfaces de page', () => {
    // Le moteur Word ignore les background CSS : seul un v:rect dessine l'image là-bas (même
    // technique que WYSID). Mais une shape qui enveloppe tout le mail — backdrop, canvas — ne sait
    // pas calculer sa hauteur : elle se replie en bande et peint son fond par-dessus le contenu.
    // Ces deux surfaces-là s'en tiennent donc à leur bgcolor, et il
    // reste les 2 boîtes délimitées du kitchen sink : le Container et la colonne 1.
    expect((html.match(/<v:rect /g) ?? []).length).toBe(2);
    expect((html.match(/<\/v:rect>/g) ?? []).length).toBe(2);
    expect(html).not.toContain('src="https://example.org/backdrop.jpg" color');
    expect(html).not.toContain('<v:fill type="frame" src="https://example.org/canvas.jpg"');
    // Le src du v:fill est ce que la regex d'embedImages() capture : l'option « inclure les
    // images » couvre ainsi les fonds (le CSS inline lui est invisible).
    expect(html).toContain('src="https://example.org/container.jpg"');
    expect(html).toContain('src="https://example.org/col.jpg"');
  });

  it("ne confie la marge d'aucun bloc à un <div>", () => {
    // Le moteur Word ignore le padding d'un <div> : tout le contenu se colle aux bords du canvas et
    // les fonds VML, calculés sur la largeur utile, se retrouvent plus étroits que leur bloc.
    // La cellule de tableau est le seul élément dont il respecte les
    // marges — d'où BlockSection, et d'où les tableaux imbriqués de WYSID.
    expect(html).not.toMatch(/<div[^>]*padding/);
  });

  it('embarque le reset Outlook de WYSID', () => {
    // Repris de `foundation_email.scss` : sans mso-table-lspace/rspace, Word ajoute ses propres
    // gouttières autour de chaque table. Sélecteurs d'éléments = inlinés par Emogrifier, donc ils
    // survivent à la perte du <style>.
    expect(html).toContain('table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }');
    expect(html).toContain('mso-line-height-rule: exactly');
    // Word coupe les mots dans une textbox VML s'il n'en est pas explicitement dissuadé.
    expect(html).toContain('mso-hyphenate: none');
  });

  it('donne à chaque shape VML une largeur en pixels', () => {
    // `mso-width-percent:1000` s'évalue contre une largeur que Word ne sait pas résoudre : la shape
    // prend toute la page et étire la table qui la contient, et le mail entier avec. La grille est
    // fixe, donc AvailableWidth calcule la largeur.
    expect(html).not.toContain('mso-width-percent');
    const shapes = html.match(/<v:rect [^>]*>/g) ?? [];
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes.filter((shape) => !/style="width:\d+px;"/.test(shape))).toEqual([]);
  });

  it("n'imbrique jamais deux shapes VML", () => {
    // Word n'imbrique pas les shapes : un v:rect ouvert dans la textbox d'un autre perd sa hauteur.
    // La garde est un contexte React — elle ne tient que si aucun bloc ne rouvre un rect à la main.
    const shapes = html.match(/<v:rect |<\/v:rect>/g) ?? [];
    let depth = 0;
    for (const tag of shapes) {
      depth += tag === '</v:rect>' ? -1 : 1;
      expect(depth).toBeLessThanOrEqual(1);
    }
    expect(depth).toBe(0);
  });

  it('ne laisse aucune image dépasser la largeur du canvas', () => {
    // Word ignore max-width : une image déclarée à 800px étire toute la table Outlook.
    const widths = (html.match(/<img\b[^>]*>/g) ?? []).map((tag) => Number(tag.match(/\bwidth="(\d+)"/)?.[1] ?? 0));
    expect(widths.length).toBeGreaterThan(0);
    expect(widths.filter((width) => width > EMAIL_CANVAS_WIDTH)).toEqual([]);
  });

  it("n'enveloppe aucune shape VML dans un élément", () => {
    // Posées par un dangerouslySetInnerHTML, les moitiés de commentaire seraient dans un <span>, et Word
    // referme le <v:rect>/<v:textbox> encore ouverts sur ce </span> : la shape tombe vide. Le ghost
    // padding du bouton peut rester dans son span : son commentaire ouvre ET ferme son <i>.
    expect(html).not.toContain(MSO_RAW_ATTR);
    expect(html).not.toMatch(/<span[^>]*>\s*<!--\[if gte mso 9\]>/);
    expect(html).not.toMatch(/<\/v:rect><!\[endif\]-->\s*<\/span>/);
  });

  it('épingle la largeur du canvas par un attribut, pas par du CSS', () => {
    // Outlook classique ignore `max-width`, la règle `[if mso]` de MailerHelper et une ghost table ;
    // l'attribut HTML, lui, n'est ignoré par aucun moteur.
    expect(html).toMatch(new RegExp(`<table id="acym-email-canvas"[^>]*width="${EMAIL_CANVAS_WIDTH}"`));
    // Contrepartie : sans règle mobile, ces 580px deviendraient une largeur fixe sur téléphone.
    expect(html).toMatch(/@media only screen and \(max-width: 596px\) \{ #acym-email-canvas \{ width: 100% !important; \} \}/);
    // Les add-ons posent `max-width:532px` en inline sur leurs images : sans cette règle, le canvas reste à 580px sur téléphone.
    expect(html).toContain('@media only screen and (max-width: 596px) { .acym-fluid-images img { max-width: 100% !important; }');
    expect(html).toContain('.acym-force-mobile .acym-fluid-images img { max-width: 100% !important; }');
  });

  it("pose l'attribut background en repli sur les surfaces qui le supportent", () => {
    const wrapperTag = html.match(/<table[^>]*acym-email-wrapper[^>]*>/)?.[0] ?? '';
    expect(wrapperTag).toContain('background="https://example.org/backdrop.jpg"');
    const canvasTag = html.match(/<table[^>]*acym-email-canvas[^>]*>/)?.[0] ?? '';
    expect(canvasTag).toContain('background="https://example.org/canvas.jpg"');
    const firstColTag = html.match(/<td[^>]*acym-stack-col[^>]*>/)?.[0] ?? '';
    expect(firstColTag).toContain('background="https://example.org/col.jpg"');
  });

  it("embarque la règle d'empilement mobile et sa classe sur chaque colonne", () => {
    // La @media est le seul CSS à classes qui survit à l'envoi (CssInliner patché →
    // $acymailingEmogrifiedMediaCSS → <head> final) ; c'est aussi elle qui fait que HtmlPruner
    // garde `acym-stack-col` sur les td. Breakpoint 596px = celui de Foundation, iso-WYSID.
    expect(html).toMatch(/@media only screen and \(max-width: 596px\) \{ \.acym-stack-col \{ display: block !important; width: 100% !important;/);
    const columnTds = html.match(/<td[^>]*class="acym-stack-col"[^>]*>/g) ?? [];
    expect(columnTds.length).toBe(2); // les 2 colonnes actives du kitchen sink
  });
});

// Le fond d'une colonne est peint sur son td, carré : il ne doit pas passer par-dessus les coins arrondis de la zone.
describe('arrondi des colonnes', () => {
  const render = (style: Record<string, unknown>) =>
    renderToStaticMarkup(
      {
        root: { type: 'EmailLayout', data: { canvasColor: '#FFFFFF', childrenIds: ['cols'] } },
        cols: {
          type: 'ColumnsContainer',
          data: {
            style,
            props: {
              columnsCount: 2,
              columnStyles: [{ backgroundColor: '#FF0000' }, { backgroundColor: '#00FF00' }, null, null],
              columns: [{ childrenIds: [] }, { childrenIds: [] }, { childrenIds: [] }, { childrenIds: [] }],
            },
          },
        },
      } as TReaderDocument,
      { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES },
    );
  const columnTds = (out: string) => out.match(/<td[^>]*class="acym-stack-col[^"]*"[^>]*>/g) ?? [];

  it("arrondit les coins extérieurs des colonnes, à plat puis empilées", () => {
    const out = render({ borderRadius: 12, padding: { top: 0, right: 0, bottom: 0, left: 0 } });
    const [first, last] = columnTds(out);

    expect(first).toMatch(/border-top-left-radius:12px;border-bottom-left-radius:12px/);
    expect(first).not.toMatch(/right-radius/);
    expect(first).toMatch(/acym-stack-first-r-12/);
    expect(last).toMatch(/border-top-right-radius:12px;border-bottom-right-radius:12px/);
    expect(last).not.toMatch(/left-radius/);
    expect(last).toMatch(/acym-stack-last-r-12/);
    // Un tableau en border-collapse:collapse ignore le border-radius de ses cellules
    expect(out).toMatch(/table-layout:fixed;border-collapse:separate/);
    expect(out).toMatch(/@media only screen and \(max-width: 596px\) \{ \.acym-stack-first-r-12 \{ border-radius: 12px 12px 0 0 !important; \}/);
  });

  it("retranche la bordure et la marge de la zone, et n'arrondit plus quand elles couvrent l'arrondi", () => {
    const inset = render({ borderRadius: 12, borderColor: '#000000', borderWidth: 2, padding: { top: 4, right: 4, bottom: 4, left: 4 } });
    expect(columnTds(inset)[0]).toMatch(/border-top-left-radius:6px/);

    const covered = render({ borderRadius: 12, padding: { top: 16, right: 16, bottom: 16, left: 16 } });
    expect(columnTds(covered).join('')).not.toMatch(/radius|acym-stack-first-r/);
    expect(covered).toMatch(/table-layout:fixed;border-collapse:collapse/);
  });
});

// La bordure d'une zone est retranchée de la largeur transmise au contenu, sinon une image pleine largeur
// pousse le tableau hors du canevas.
describe('bordure des zones', () => {
  const zoneStyle = { borderColor: '#000000', borderWidth: 5, padding: { top: 0, right: 0, bottom: 0, left: 0 } };
  const image = { type: 'Image', data: { props: { url: 'https://example.org/i.jpg', alt: 'i', width: 2000, height: 1000 }, style: { padding: { top: 0, right: 0, bottom: 0, left: 0 } } } };
  const imageWidth = (doc: Record<string, unknown>) => {
    const out = renderToStaticMarkup(doc as TReaderDocument, { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES });
    return Number(out.match(/<img\b[^>]*\bwidth="(\d+)"/)?.[1]);
  };

  it("retranche la bordure d'un conteneur", () => {
    expect(imageWidth({
      root: { type: 'EmailLayout', data: { canvasColor: '#FFFFFF', childrenIds: ['box'] } },
      box: { type: 'Container', data: { style: zoneStyle, props: { childrenIds: ['img'] } } },
      img: image,
    })).toBe(EMAIL_CANVAS_WIDTH - 10);
  });

  it("retranche la bordure d'une zone à colonnes", () => {
    expect(imageWidth({
      root: { type: 'EmailLayout', data: { canvasColor: '#FFFFFF', childrenIds: ['cols'] } },
      cols: {
        type: 'ColumnsContainer',
        data: { style: zoneStyle, props: { columnsCount: 1, columns: [{ childrenIds: ['img'] }, { childrenIds: [] }, { childrenIds: [] }, { childrenIds: [] }] } },
      },
      img: image,
    })).toBe(EMAIL_CANVAS_WIDTH - 10);
  });
});

// Une icône remplacée par celle d'un autre réseau garde le nom saisi dans la configuration, jusque dans le mail envoyé
describe('nom des réseaux sociaux', () => {
  const doc = {
    root: { type: 'EmailLayout', data: { canvasColor: '#FFFFFF', childrenIds: ['follow'] } },
    follow: { type: 'Follow', data: { props: { networks: [{ type: 'facebook', url: 'https://example.org' }, { type: 'x', url: '' }] } } },
  } as TReaderDocument;
  const render = (socialNames?: Record<string, string>) =>
    renderToStaticMarkup(doc, { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES, phpConfig: { ...PHP_CONFIG, socialNames } });

  it('envoie le nom saisi dans le title et le alt', () => {
    const out = render({ facebook: 'Slack' });
    expect(out).toMatch(/title="Slack"/);
    expect(out).toMatch(/alt="Slack"/);
    expect(out).not.toMatch(/Facebook/);
    expect(out).toMatch(/alt="X"/);
  });

  it('garde le nom par défaut sans nom saisi', () => {
    expect(render()).toMatch(/alt="Facebook"/);
    expect(render({ facebook: '  ' })).toMatch(/alt="Facebook"/);
  });
});

// Dans une colonne étroite, le contenu dynamique demande au serveur une image à la largeur de la colonne
describe('contenu dynamique dans une colonne', () => {
  it("ramène la largeur de l'image à celle de la colonne", () => {
    const zero = { top: 0, right: 0, bottom: 0, left: 0 };
    const out = renderToStaticMarkup({
      root: { type: 'EmailLayout', data: { canvasColor: '#FFFFFF', childrenIds: ['cols'] } },
      cols: { type: 'ColumnsContainer', data: { style: { padding: zero }, props: { columnsCount: 4, columns: [{ childrenIds: ['dc'] }, { childrenIds: [] }, { childrenIds: [] }, { childrenIds: [] }] } } },
      dc: { type: 'DynamicContent', data: { style: { padding: { top: 0, right: 10, bottom: 0, left: 10 } }, props: { shortcode: '{woocommerce:15|pict:resized|maxwidth:150|maxheight:150|format:TOP_IMG}' } } },
    } as unknown as TReaderDocument, { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES });
    // 580 / 4 = 145px of column, minus the block's 2 × 10px
    expect(out).toContain('{woocommerce:15|pict:resized|maxwidth:125|maxheight:150|format:TOP_IMG|orig_maxwidth:150}');
  });
});

describe('video without a thumbnail', () => {
  it('sends nothing instead of the editor placeholder', () => {
    const out = renderToStaticMarkup(
      {
        root: { type: 'EmailLayout', data: { childrenIds: ['video'] } },
        video: { type: 'Video', data: { props: { videoUrl: 'https://example.org/unsupported', thumbnailUrl: '' } } },
      } as TReaderDocument,
      { rootBlockId: 'root', globalStyles: DEFAULT_GLOBAL_STYLES },
    );

    expect(out).not.toContain('PASTE_VIDEO');
    expect(out).not.toContain('min-height:200px');
  });
});
