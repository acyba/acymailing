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
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import {Close, Search} from '@mui/icons-material';
import {usePhpConfig} from '../PhpConfigContext';
import {useShadowRoot} from '../ShadowRootContext';
import {useDebouncedAbortable} from '../hooks/useApiPicker';

type UnsplashPickerProps = {
    open: boolean;
    onClose: () => void;
    onSelect: (url: string, alt?: string) => void;
};

type UnsplashItem = {
    thumbUrl: string;
    fullUrl: string;
    width: number;
    height: number;
    photographer: string;
};

const LIMIT = 24;
const SEARCH_DEBOUNCE_MS = 500;
const DEFAULT_QUERY = 'journey';

export default function UnsplashPicker({open, onClose, onSelect}: UnsplashPickerProps) {
    const config = usePhpConfig();
    const containerElement = useShadowRoot();
    const apiKey = config.unsplashKey ?? '';
    const [query, setQuery] = useState('');
    // The picker stays mounted between opens and keeps the typed search: reopening runs that search again
    const queryRef = useRef(query);
    queryRef.current = query;
    const [orientation, setOrientation] = useState('all');
    const [images, setImages] = useState<UnsplashItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const scrollRef = useRef<HTMLDivElement>(null);
    const { debounceRef, abortRef } = useDebouncedAbortable();

    const searchImages = useCallback(
        async (searchQuery: string, searchPage: number, append: boolean) => {
            if (!apiKey) return;
            // Cancel any previous in-flight search so out-of-order responses don't clobber state
            abortRef.current?.abort();
            const controller = new AbortController();
            abortRef.current = controller;
            setLoading(true);
            setError(null);
            try {
                const q = searchQuery.trim() || DEFAULT_QUERY;
                let url = `https://api.unsplash.com/search/photos?per_page=${LIMIT}&page=${searchPage}&query=${encodeURIComponent(q)}&client_id=${apiKey}`;
                if (orientation !== 'all') {
                    url += `&orientation=${orientation}`;
                }
                const res = await fetch(url, { signal: controller.signal });
                // A revoked or invalid key answers 401 with JSON: show the load error, not "no results"
                if (!res.ok) throw new Error(String(res.status));
                const data = await res.json();
                const items: UnsplashItem[] = (data.results || []).map((img: any) => ({
                    thumbUrl: img.urls?.small || img.urls?.thumb || '',
                    fullUrl: img.urls?.regular || img.urls?.full || '',
                    width: img.width || 0,
                    height: img.height || 0,
                    photographer: img.user?.name || '',
                }));
                setImages(append ? (prev) => [...prev, ...items] : items);
                setHasMore(items.length >= LIMIT);
            } catch (e) {
                if ((e as Error)?.name === 'AbortError') return;
                setError(t('ACYM_COULD_NOT_LOAD_UNSPLASH'));
            } finally {
                if (abortRef.current === controller) setLoading(false);
            }
        },
        [apiKey, orientation],
    );

    useEffect(() => {
        if (open && apiKey) {
            setPage(1);
            searchImages(queryRef.current, 1, false);
        }
    }, [open, apiKey, searchImages]);

    const handleSearchChange = (value: string) => {
        setQuery(value);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            setPage(1);
            searchImages(value, 1, false);
        }, SEARCH_DEBOUNCE_MS);
    };

    const handleOrientationChange = (_: unknown, value: string | null) => {
        if (!value) return;
        setOrientation(value);
        setPage(1);
        // searchImages depends on the orientation, so the open effect runs the search again
    };

    const handleScroll = () => {
        const el = scrollRef.current;
        if (!el || loading || !hasMore) return;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) {
            const newPage = page + 1;
            setPage(newPage);
            searchImages(query, newPage, true);
        }
    };

    const handleSelect = (img: UnsplashItem) => {
        onSelect(img.fullUrl, `Photo by ${img.photographer} on Unsplash`);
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
                {t('ACYM_SEARCH_IMAGES')}
                <IconButton onClick={onClose} size="small" aria-label={t('ACYM_CLOSE')}><Close /></IconButton>
            </DialogTitle>
            <DialogContent sx={{p: 2, pt: 0}}>
                {apiKey === '' ? (
                    <Typography color="error" sx={{py: 2}}>
                        {t('ACYM_UNSPLASH_KEY_NEEDED')}
                    </Typography>
                ) : (
                    <>
                        <Box sx={{display: 'flex', gap: 1, mb: 2, alignItems: 'center'}}>
                            <TextField
                                fullWidth
                                size="small"
                                placeholder={t('ACYM_SEARCH_IMAGES')}
                                value={query}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        setPage(1);
                                        searchImages(query, 1, false);
                                    }
                                }}
                                autoFocus
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
                                    ),
                                }}
                            />
                            <ToggleButtonGroup
                                size="small"
                                value={orientation}
                                exclusive
                                onChange={handleOrientationChange}
                            >
                                <ToggleButton value="all" sx={{fontSize: 11, px: 1}}>{t('ACYM_ALL')}</ToggleButton>
                                <ToggleButton value="landscape" sx={{fontSize: 11, px: 1}}>{t('ACYM_LANDSCAPE')}</ToggleButton>
                                <ToggleButton value="portrait" sx={{fontSize: 11, px: 1}}>{t('ACYM_PORTRAIT')}</ToggleButton>
                            </ToggleButtonGroup>
                        </Box>

                        {error && <Typography color="error" sx={{mb: 1}}>{error}</Typography>}

                        <Box
                            ref={scrollRef}
                            onScroll={handleScroll}
                            sx={{
                                maxHeight: '55vh',
                                overflowY: 'auto',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: 0.5,
                            }}
                        >
                            {images.map((img, i) => (
                                <Box
                                    key={`${img.fullUrl}-${i}`}
                                    onClick={() => handleSelect(img)}
                                    sx={{
                                        cursor: 'pointer',
                                        borderRadius: '4px',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        '&:hover': {opacity: 0.85},
                                        '&:hover .unsplash-credit': {opacity: 1},
                                    }}
                                >
                                    <img
                                        src={img.thumbUrl}
                                        alt={t('ACYM_PHOTO_BY_X').replace('%s', img.photographer)}
                                        style={{width: '100%', display: 'block', aspectRatio: '4/3', objectFit: 'cover'}}
                                        loading="lazy"
                                    />
                                    <Typography
                                        className="unsplash-credit"
                                        variant="caption"
                                        sx={{
                                            position: 'absolute',
                                            bottom: 0,
                                            left: 0,
                                            right: 0,
                                            bgcolor: 'rgba(0,0,0,0.6)',
                                            color: '#fff',
                                            px: 0.5,
                                            py: 0.25,
                                            opacity: 0,
                                            transition: 'opacity 0.15s',
                                            fontSize: 10,
                                        }}
                                    >
                                        {img.photographer}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>

                        {loading && (
                            <Box sx={{display: 'flex', justifyContent: 'center', py: 2}}>
                                <CircularProgress size={24} />
                            </Box>
                        )}

                        {!loading && images.length === 0 && (
                            <Typography color="text.secondary" sx={{py: 2, textAlign: 'center'}}>{t('ACYM_NO_RESULTS_FOUND')}</Typography>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
