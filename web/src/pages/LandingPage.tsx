import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Box,
  Compass,
  Layers,
  PenTool,
  Sparkles,
  Sun,
  Trees,
} from 'lucide-react';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

const STYLES = [
  {
    name: 'Luxury Contemporary',
    desc: 'Slatted timber pergolas, lap pools, architectural lighting & crisp stone paving.',
  },
  {
    name: 'Japanese Zen',
    desc: 'Raked gravel courtyards, koi ponds, Japanese maples, boulders & stone lanterns.',
  },
  {
    name: 'Tropical Paradise',
    desc: 'Layered palms, resort water features, natural stone decks & lush botanical foliage.',
  },
  {
    name: 'Natural Cottage',
    desc: 'Arched timber bridges, lotus ponds, vine arbors, winding stone paths & gazebos.',
  },
  {
    name: 'Modern Minimalist',
    desc: 'Geometric lawns, stacked-stone water walls, bollard path lighting & specimen trees.',
  },
  {
    name: 'Mediterranean',
    desc: 'Warm limestone terraces, terracotta planters, olive trees & fragrant lavender borders.',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-cream-100 text-ink-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-cream-200/80 bg-cream-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900 text-brass-400">
              <Trees className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-xl font-bold text-forest-900">
                GardenForge AI
              </span>
              <span className="ml-2 hidden rounded-full bg-forest-900/10 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 sm:inline">
                3D Studio
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-ink-700 md:flex">
            <a href="#workflow" className="hover:text-forest-900">
              Workflow
            </a>
            <a href="#styles" className="hover:text-forest-900">
              Landscape Styles
            </a>
            <Link to="/gallery" className="hover:text-forest-900">
              Gallery
            </Link>
            <Link to="/editor-3d" className="hover:text-forest-900">
              3D Editor
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-xl border border-forest-800/20 bg-white px-4 py-2 text-sm font-semibold text-forest-900 transition hover:bg-cream-200/60"
            >
              Dashboard
            </Link>
            <Link
              to="/editor-3d"
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-forest-800"
            >
              <span>Launch 3D Studio</span>
              <ArrowRight className="h-4 w-4 text-brass-400" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-forest-950 text-cream-50">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(199,167,108,0.18),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(46,125,91,0.28),transparent_52%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brass-500/40 bg-forest-900/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brass-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Gemini 2.5 Vision · Three.js 3D · FLUX.2 Klein 9B</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Sketch, Sculpt in 3D, and Render Living Landscapes.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream-200/85 sm:text-lg">
              Turn hand-drawn garden plans into interactive Three.js 3D sanctuaries—then
              transform any camera angle or pencil sketch into a 1024×1024 architectural
              visualization with AI.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/editor-3d"
                className="inline-flex items-center gap-2.5 rounded-xl bg-brass-500 px-6 py-3.5 text-sm font-bold text-forest-950 shadow-lg transition hover:bg-brass-400"
              >
                <Box className="h-4 w-4" />
                <span>Open 3D Garden Editor</span>
              </Link>
              <Link
                to="/sketch-studio"
                className="inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
              >
                <PenTool className="h-4 w-4 text-brass-400" />
                <span>Upload a Sketch</span>
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-8 text-sm">
              <div>
                <div className="font-display text-2xl font-bold text-white">18+</div>
                <div className="text-xs text-cream-200/70">Interactive 3D Assets</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-white">1024px</div>
                <div className="text-xs text-cream-200/70">FLUX.2 Klein 9B Output</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-white">7-Pt</div>
                <div className="text-xs text-cream-200/70">Gemini Spatial Critique</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/15 bg-forest-900/60 p-3 shadow-2xl backdrop-blur">
              <BeforeAfterSlider
                beforeUrl="/media/samples/sketch_topdown_pool.jpg"
                afterUrl="/media/gallery/GardenForge_HD_1024.png"
                beforeLabel="Hand-Drawn Plan"
                afterLabel="FLUX.2 Klein 9B"
                className="aspect-square"
              />
              <div className="mt-3 flex items-center justify-between px-2 pb-1 text-xs text-cream-200/80">
                <span>Drag the slider to compare pencil sketch vs. AI render</span>
                <Link to="/ai-renderer" className="font-semibold text-brass-400 hover:underline">
                  Try in AI Renderer →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section id="workflow" className="mx-auto max-w-7xl px-6 py-20">
        <div className="max-w-2xl">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-forest-700">
            End-to-End Pipeline
          </div>
          <h2 className="mt-2 font-display text-3xl font-bold text-forest-900 sm:text-4xl">
            One unified studio from rough pencil lines to photorealistic 3D worlds.
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-cream-200 bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900 text-brass-400">
              <PenTool className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-forest-900">
              1. Sketch Studio & Gemini Vision
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
              Clean pencil lines with OpenCV Edge Detection or Clean Line Art, run Gemini
              2.5’s 7-part architectural analysis, and automatically extract spatial
              coordinates for 3D modeling.
            </p>
            <Link
              to="/sketch-studio"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-forest-600"
            >
              Open Sketch Studio <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900 text-brass-400">
              <Compass className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-forest-900">
              2. Interactive Three.js 3D Editor
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
              Place pools, lotus ponds, arched bridges, timber pergolas, gazebos, stepping
              stones, and trees. Orbit, drag, rotate, adjust sun elevation, and snapshot any
              angle.
            </p>
            <Link
              to="/editor-3d"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-forest-600"
            >
              Launch 3D Editor <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-cream-200 bg-white p-7 shadow-sm">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900 text-brass-400">
              <Sun className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-xl font-bold text-forest-900">
              3. FLUX.2 AI Renderer & Gallery
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
              Render your sketch or 3D viewport snapshot at 1024×1024 via Cloudflare Workers
              AI, tune golden-hour or twilight lighting, and archive versions in your
              Gallery.
            </p>
            <Link
              to="/ai-renderer"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:text-forest-600"
            >
              Open AI Renderer <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Reference Archetypes + Styles */}
      <section id="styles" className="border-t border-cream-200 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.22em] text-forest-700">
                Curated Styles & Starter Archetypes
              </div>
              <h2 className="mt-2 font-display text-3xl font-bold text-forest-900">
                Six architectural directions, ready for any plot.
              </h2>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-sm font-semibold text-forest-800 hover:underline"
            >
              <Layers className="h-4 w-4" />
              Browse Starter Projects
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STYLES.map((style) => (
              <div
                key={style.name}
                className="rounded-2xl border border-cream-200 bg-cream-50 p-6 transition hover:border-forest-700/40 hover:shadow-md"
              >
                <h3 className="font-display text-lg font-bold text-forest-900">
                  {style.name}
                </h3>
                <p className="mt-2 text-sm text-ink-700">{style.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                img: '/media/samples/sketch_topdown_pool.jpg',
                title: 'Poolside Pergola Plan',
                sub: 'Top-Down Architectural Site Plan',
              },
              {
                img: '/media/samples/sketch_courtyard_waterfall.jpg',
                title: 'Courtyard Waterfall & Lounge',
                sub: 'Contemporary Eye-Level Perspective',
              },
              {
                img: '/media/samples/sketch_bridge_gazebo.jpg',
                title: 'Lotus Pond, Bridge & Gazebo',
                sub: 'Traditional Garden Perspective',
              },
            ].map((sample) => (
              <div
                key={sample.title}
                className="overflow-hidden rounded-2xl border border-cream-200 bg-cream-50"
              >
                <img
                  src={sample.img}
                  alt={sample.title}
                  className="h-56 w-full object-cover"
                />
                <div className="p-4">
                  <div className="font-display text-base font-bold text-forest-900">
                    {sample.title}
                  </div>
                  <div className="text-xs text-ink-500">{sample.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-cream-200 bg-forest-950 px-6 py-8 text-center text-xs text-cream-200/75">
        GardenForge AI · Unified FastAPI + React + Three.js Landscape Architecture Platform
      </footer>
    </div>
  );
};
