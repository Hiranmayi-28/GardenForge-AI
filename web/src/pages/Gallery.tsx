import React, { useEffect, useState } from 'react';
import { Download, Search, Trash2, X } from 'lucide-react';
import { api, GenerationItem } from '../api/client';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

const FILTER_STYLES = [
  'All',
  'Luxury Contemporary',
  'Modern Minimalist',
  'Japanese Zen',
  'Tropical Paradise',
  'Mediterranean',
  'Natural Cottage',
];

export const Gallery: React.FC = () => {
  const [items, setItems] = useState<GenerationItem[]>([]);
  const [styleFilter, setStyleFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<GenerationItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadGallery = async (style: string) => {
    setLoading(true);
    try {
      const data = await api.listGallery(style);
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGallery(styleFilter);
  }, [styleFilter]);

  const filtered = items.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.style.toLowerCase().includes(q) ||
      item.prompt.toLowerCase().includes(q)
    );
  });

  const handleDelete = async (id: number) => {
    await api.deleteGalleryItem(id);
    if (selected?.id === id) setSelected(null);
    loadGallery(styleFilter);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-forest-900">
            Design Gallery
          </h1>
          <p className="mt-1 text-sm text-ink-700">
            Inspect every saved landscape concept alongside its original sketch or 3D
            snapshot.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search renders or prompts..."
            className="w-full rounded-xl border border-cream-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-forest-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {FILTER_STYLES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStyleFilter(st)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              styleFilter === st
                ? 'bg-forest-900 text-white'
                : 'border border-cream-200 bg-white text-ink-700 hover:bg-cream-200/60'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-cream-200 bg-white p-12 text-center text-sm text-ink-500">
          Loading gallery designs...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-200 bg-white p-12 text-center text-sm text-ink-500">
          No renders found for this filter yet. Generate one in AI Renderer or 3D Editor!
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => setSelected(item)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-square overflow-hidden bg-cream-200">
                <img
                  src={item.rendered_image_url}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-forest-950/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                  {item.source_type === '3d_snapshot' ? 'From 3D' : 'From Sketch'}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between text-xs text-brass-600 font-semibold">
                  <span>{item.style}</span>
                  <span className="font-mono text-ink-500">
                    {item.width}×{item.height}
                  </span>
                </div>
                <h3 className="mt-1 truncate font-display text-lg font-bold text-forest-900">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-ink-700">
                  {item.prompt || 'AI Landscape Architecture Render'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-cream-200 pb-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-brass-600">
                  {selected.style} · {selected.lighting}
                </div>
                <h2 className="font-display text-2xl font-bold text-forest-900">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-cream-200 p-2 text-ink-700 hover:bg-cream-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                {selected.source_image_url ? (
                  <BeforeAfterSlider
                    beforeUrl={selected.source_image_url}
                    afterUrl={selected.rendered_image_url}
                    beforeLabel="Source Input"
                    afterLabel="AI Render"
                    className="aspect-square w-full"
                  />
                ) : (
                  <img
                    src={selected.rendered_image_url}
                    alt={selected.title}
                    className="w-full rounded-2xl object-cover"
                  />
                )}
              </div>
              <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
                <div className="space-y-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Prompt Used
                    </div>
                    <div className="mt-1.5 max-h-40 overflow-y-auto rounded-xl bg-cream-50 p-3 text-xs leading-relaxed text-ink-900">
                      {selected.prompt || 'Default architectural style prompt.'}
                    </div>
                  </div>
                  {selected.gemini_analysis && (
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-ink-500">
                        Gemini Analysis Summary
                      </div>
                      <div className="mt-1.5 max-h-40 overflow-y-auto rounded-xl bg-cream-50 p-3 text-xs leading-relaxed text-ink-700">
                        {selected.gemini_analysis}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3 border-t border-cream-200 pt-4">
                  <a
                    href={selected.rendered_image_url}
                    download={`${selected.title.replace(/\s+/g, '_')}.png`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
                  >
                    <Download className="h-4 w-4" /> Download PNG
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDelete(selected.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
