import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
    Box,
    CircularProgress,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    TextField,
    Typography,
} from '@mui/material';
import {Close, Search} from '@mui/icons-material';
import {usePhpConfig} from '../PhpConfigContext';
import {useShadowRoot} from '../ShadowRootContext';
import {useDebouncedAbortable} from '../hooks/useApiPicker';

type GifPickerProps = {
    open: boolean;
    onClose: () => void;
    onSelect: (url: string) => void;
};

type GifItem = {
    title: string;
    thumbUrl: string;
    thumbWidth: number;
    thumbHeight: number;
    fullUrl: string;
};

const LIMIT = 24;
const SEARCH_DEBOUNCE_MS = 500;
const FALLBACK_THUMB_SIZE = 200;
const DEFAULT_QUERY = 'hello';

export default function GifPicker({open, onClose, onSelect}: GifPickerProps) {
    const config = usePhpConfig();
    const containerElement = useShadowRoot();
    const apiKey = config.giphyKey ?? '';
    const [query, setQuery] = useState('');
    // The picker stays mounted between opens and keeps the typed search: reopening runs that search again
    const queryRef = useRef(query);
    queryRef.current = query;
    const [gifs, setGifs] = useState<GifItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const scrollRef = useRef<HTMLDivElement>(null);
    const { debounceRef, abortRef } = useDebouncedAbortable();

    const searchGifs = useCallback(
        async (searchQuery: string, searchOffset: number, append: boolean) => {
            if (!apiKey) return;
            // Cancel any previous in-flight search so out-of-order responses don't clobber state
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            setLoading(true);
            setError(null);
            try {
                const q = searchQuery.trim() || DEFAULT_QUERY;
                const url = `https://api.giphy.com/v1/gifs/search?rating=g&limit=${LIMIT}&offset=${searchOffset}&q=${encodeURIComponent(q)}&api_key=${apiKey}`;
                const res = await fetch(url, { signal: controller.signal });
                // A revoked or invalid key answers 401 with JSON: show the load error, not "no results"
                if (!res.ok) throw new Error(String(res.status));
                const data = await res.json();
                const items: GifItem[] = (data.data || []).map((g: any) => ({
                    title: g.title || '',
                    thumbUrl: g.images?.fixed_width?.webp || g.images?.fixed_width?.url || '',
                    thumbWidth: parseInt(g.images?.fixed_width?.width, 10) || FALLBACK_THUMB_SIZE,
                    thumbHeight: parseInt(g.images?.fixed_width?.height, 10) || FALLBACK_THUMB_SIZE,
                    fullUrl: g.images?.original?.webp || g.images?.original?.url || '',
                }));
                setGifs(append ? (prev) => [...prev, ...items] : items);
                setHasMore(items.length >= LIMIT);
            } catch (e) {
                if ((e as Error)?.name === 'AbortError') return;
                setError(t('ACYM_COULD_NOT_LOAD_GIF_TRY_AGAIN'));
            } finally {
                if (abortRef.current === controller) setLoading(false);
            }
        },
        [apiKey],
    );

    useEffect(() => {
        if (open && apiKey) {
            setOffset(0);
            searchGifs(queryRef.current, 0, false);
        }
    }, [open, apiKey, searchGifs]);

    const handleSearchChange = (value: string) => {
        setQuery(value);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setOffset(0);
            searchGifs(value, 0, false);
        }, SEARCH_DEBOUNCE_MS);
    };

    const handleScroll = () => {
        const el = scrollRef.current;
        if (!el || loading || !hasMore) return;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
            const newOffset = offset + LIMIT;
            setOffset(newOffset);
            searchGifs(query, newOffset, true);
        }
    };

    const handleSelect = (gif: GifItem) => {
        onSelect(gif.fullUrl);
        onClose();
    };

    if (!open) return null;

    return (
        <Dialog
            open
            onClose={onClose}
            maxWidth="md"
            fullWidth
            container={() => containerElement}
            PaperProps={{sx: {borderRadius: '8px', maxHeight: '80vh'}}}
        >
            <DialogTitle sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1}}>
                {t('ACYM_SEARCH_GIFS')}
                <IconButton onClick={onClose} size="small" aria-label={t('ACYM_CLOSE')}><Close /></IconButton>
            </DialogTitle>
            <DialogContent sx={{p: 2, pt: 0}}>
                {apiKey === '' ? (
                    <Typography color="error" sx={{py: 2}}>
                        {t('ACYM_GIPHY_KEY_NEEDED')}
                    </Typography>
                ) : (
                    <>
                        <TextField
                            fullWidth
                            size="small"
                            placeholder={t('ACYM_SEARCH_GIFS')}
                            value={query}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    setOffset(0);
                                    searchGifs(query, 0, false);
                                }
                            }}
                            autoFocus
                            sx={{mb: 2}}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
                                ),
                            }}
                        />

                        {error && <Typography color="error" sx={{mb: 1}}>{error}</Typography>}

                        <Box
                            ref={scrollRef}
                            onScroll={handleScroll}
                            sx={{
                                maxHeight: '55vh',
                                overflowY: 'auto',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(4, 1fr)',
                                gap: 0.5,
                            }}
                        >
                            {gifs.map((gif, i) => (
                                <Box
                                    key={`${gif.fullUrl}-${i}`}
                                    onClick={() => handleSelect(gif)}
                                    sx={{
                                        cursor: 'pointer',
                                        borderRadius: '4px',
                                        overflow: 'hidden',
                                        '&:hover': {opacity: 0.8},
                                    }}
                                >
                                    <img
                                        src={gif.thumbUrl}
                                        alt={gif.title}
                                        style={{width: '100%', display: 'block'}}
                                        loading="lazy"
                                    />
                                </Box>
                            ))}
                        </Box>

                        {loading && (
                            <Box sx={{display: 'flex', justifyContent: 'center', py: 2}}>
                                <CircularProgress size={24} />
                            </Box>
                        )}

                        {!loading && gifs.length === 0 && <Typography color="text.secondary" sx={{py: 2, textAlign: 'center'}}>{t('ACYM_NO_RESULTS_FOUND')}</Typography>}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
