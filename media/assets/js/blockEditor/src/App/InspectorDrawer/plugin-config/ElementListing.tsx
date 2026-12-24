import React, { useEffect, useRef, useState } from 'react';

import { Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import { CheckOutlined } from '@mui/icons-material';

import { usePhpConfig } from '@/PhpConfigContext';
import { getListingJson, ListingData, ListingItem } from '@/services/dynamicService';

type Props = {
  listing: ListingData;
  pluginId: string;
  selectedIds: string[];
  multiSelect: boolean;
  onToggle: (id: string, multiSelect: boolean) => void;
};

function initialFilters(listing: ListingData): Record<string, string> {
  return Object.fromEntries((listing.filters ?? []).map((filter) => [filter.name, filter.value]));
}

function itemLabel(item: ListingItem, labelKey?: string): string {
  const label = labelKey ? item[labelKey] : undefined;
  return String(label ?? item.title ?? item.name ?? item.label ?? item.id);
}

export default function ElementListing({ listing, pluginId, selectedIds, multiSelect, onToggle }: Props) {
  const config = usePhpConfig();
  const searchable = listing.type === 'elements';
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(() => initialFilters(listing));
  const [items, setItems] = useState(listing.items);
  const [total, setTotal] = useState(listing.total ?? listing.items.length);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const page = useRef(1);
  // Never merged: the term asked for, and the one the rows on screen actually answer
  const requestedSearch = useRef('');
  const shownSearch = useRef('');
  const lastRequest = useRef(0);

  useEffect(() => {
    // A search still in flight belongs to the previous block and must not land on this one
    lastRequest.current += 1;
    setBusy(false);
    setFailed(false);
    setSearch('');
    setFilters(initialFilters(listing));
    setItems(listing.items);
    setTotal(listing.total ?? listing.items.length);
    page.current = 1;
    requestedSearch.current = '';
    shownSearch.current = '';
  }, [listing]);

  const fetchPage = (nextPage: number, term: string, activeFilters = filters) => {
    const ticket = ++lastRequest.current;
    requestedSearch.current = term;
    setBusy(true);
    setFailed(false);

    const giveUp = () => {
      if (ticket !== lastRequest.current) return;
      requestedSearch.current = shownSearch.current;
      setFailed(true);
    };

    getListingJson(config, pluginId, { search: term, page: nextPage, filters: activeFilters })
      .then((data) => {
        if (ticket !== lastRequest.current) return;
        if (!data) {
          giveUp();

          return;
        }
        page.current = nextPage;
        shownSearch.current = term;
        if (nextPage === 1) {
          setItems(data.items);
          setTotal(data.total ?? data.items.length);

          return;
        }
        const known = new Set(items.map((item) => String(item.id)));
        const fresh = data.items.filter((item) => !known.has(String(item.id)));
        const merged = [...items, ...fresh];
        setItems(merged);
        setTotal(fresh.length ? (data.total ?? merged.length) : merged.length);
      })
      .catch(giveUp)
      .finally(() => {
        if (ticket === lastRequest.current) setBusy(false);
      });
  };

  useEffect(() => {
    if (!searchable) return;
    if (search === requestedSearch.current) return;
    if (search.length === 1) return;
    const timer = setTimeout(() => fetchPage(1, search), 400);

    return () => clearTimeout(timer);
  }, [search]);

  const changeFilter = (name: string, value: string) => {
    const next = { ...filters, [name]: value };
    setFilters(next);
    fetchPage(1, search.length === 1 ? '' : search, next);
  };

  return (
    <>
      {searchable && (
        <TextField
          fullWidth
          size="small"
          variant="standard"
          placeholder={t('ACYM_SEARCH')}
          value={search}
          onChange={(ev) => setSearch(ev.target.value)}
        />
      )}

      {searchable && (listing.filters ?? []).length > 0 && (
        <Stack direction="row" spacing={1}>
          {(listing.filters ?? []).map((filter) => (
            <TextField
              key={filter.name}
              select
              fullWidth
              size="small"
              variant="standard"
              value={filters[filter.name] ?? filter.value}
              onChange={(ev) => changeFilter(filter.name, ev.target.value)}
              // Native: the menu of a MUI select would open outside the Shadow DOM
              SelectProps={{ native: true }}
            >
              {filter.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </TextField>
          ))}
        </Stack>
      )}

      <Box role="listbox" aria-multiselectable={multiSelect} sx={{ maxHeight: 200, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
        {items.map((item) => {
          const id = String(item.id);
          const isSelected = selectedIds.includes(id);

          return (
            <Box
              key={id}
              role="option"
              aria-selected={isSelected}
              tabIndex={0}
              onClick={() => onToggle(id, multiSelect)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                onToggle(id, multiSelect);
              }}
              sx={{
                px: 1, py: 0.75, cursor: 'pointer', fontSize: 12,
                borderBottom: '1px solid', borderColor: 'divider',
                backgroundColor: isSelected ? 'primary.50' : 'transparent',
                fontWeight: isSelected ? 600 : 400,
                '&:hover': { backgroundColor: isSelected ? 'primary.100' : 'action.hover' },
                display: 'flex', alignItems: 'center', gap: 1,
              }}
            >
              {isSelected && <CheckOutlined sx={{ fontSize: 14, color: 'primary.main' }} />}
              <span>{itemLabel(item, listing.labelKey)}</span>
            </Box>
          );
        })}

        {items.length === 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', p: 1, textAlign: 'center' }}>
            {t('ACYM_NO_RESULTS_FOUND')}
          </Typography>
        )}

        {failed && (
          <Typography variant="caption" color="error" sx={{ display: 'block', p: 1, textAlign: 'center' }}>
            {t('ACYM_FAILED_LOAD_X').replace('%s', t('ACYM_CONTENT').toLowerCase())}
          </Typography>
        )}

        {!failed && items.length > 0 && items.length < total && (
          <Button fullWidth size="small" disabled={busy} onClick={() => fetchPage(page.current + 1, shownSearch.current)}>
            {busy ? <CircularProgress size={12} /> : t('ACYM_SHOW_MORE')}
          </Button>
        )}
      </Box>
    </>
  );
}
