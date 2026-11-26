import React from 'react';
import type { SceneItem } from '../../api/client';

export const AssetThumbnail: React.FC<{ type: SceneItem['type'] }> = ({ type }) => {
  const renderArt = () => {
    switch (type) {
      case 'tree_deciduous':
        return (
          <g>
            <path d="M24 38 L24 23 M24 27 L18 21 M24 25 L30 20" stroke="#5c4033" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="24" cy="16" r="8" fill="#2f6b3c" />
            <circle cx="18" cy="19" r="5.5" fill="#3c7f49" />
            <circle cx="30" cy="19" r="5.5" fill="#24532e" />
          </g>
        );
      case 'tree_maple':
        return (
          <g>
            <path d="M24 38 Q22 30 24 22 M23 27 L16 22 M24 25 L31 21" stroke="#4a372f" strokeWidth="2.3" strokeLinecap="round" fill="none" />
            <ellipse cx="24" cy="17" rx="11" ry="5.5" fill="#9e2f2f" />
            <ellipse cx="18" cy="20" rx="6.5" ry="3.5" fill="#b93e34" />
            <ellipse cx="30" cy="20" rx="6.5" ry="3.5" fill="#822222" />
          </g>
        );
      case 'tree_palm':
        return (
          <g>
            <path d="M23 38 Q26 27 24 16" stroke="#7d634a" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M24 16 Q14 11 10 18 M24 16 Q16 8 20 7 M24 16 Q32 8 36 15 M24 16 Q34 13 37 21" stroke="#3c8241" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'shrub_round':
        return (
          <g>
            <circle cx="20" cy="28" r="7" fill="#366b39" />
            <circle cx="28" cy="29" r="6" fill="#49854a" />
            <circle cx="24" cy="24" r="6.5" fill="#3e7841" />
          </g>
        );
      case 'flower_bed':
        return (
          <g>
            <rect x="8" y="27" width="32" height="7" rx="2" fill="#6b513c" />
            <circle cx="15" cy="24" r="4" fill="#38723a" />
            <circle cx="24" cy="23" r="4.5" fill="#2e6330" />
            <circle cx="33" cy="24" r="4" fill="#38723a" />
            <circle cx="15" cy="20" r="2.2" fill="#e86f7c" />
            <circle cx="24" cy="19" r="2.5" fill="#f2c14e" />
            <circle cx="33" cy="20" r="2.2" fill="#e86f7c" />
          </g>
        );
      case 'planter_pot':
        return (
          <g>
            <polygon points="18,24 30,24 28,36 20,36" fill="#b56947" />
            <rect x="17" y="22" width="14" height="2.8" rx="1" fill="#c97a57" />
            <path d="M24 22 L17 12 M24 22 L24 10 M24 22 L31 12" stroke="#3c7d41" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'pool_rect':
        return (
          <g>
            <rect x="11" y="10" width="26" height="28" rx="2.5" fill="#dfd5c3" stroke="#9e937f" strokeWidth="1.2" />
            <rect x="14.5" y="13.5" width="19" height="21" rx="1.5" fill="#2c9ab7" />
            <path d="M17 19 H29 M19 25 H31" stroke="#9ee6f5" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        );
      case 'pond_lotus':
        return (
          <g>
            <ellipse cx="24" cy="25" rx="15" ry="10" fill="#8b8579" />
            <ellipse cx="24" cy="25" rx="12" ry="7.8" fill="#275c63" />
            <circle cx="19" cy="25" r="2.6" fill="#468442" />
            <circle cx="28" cy="27" r="2.8" fill="#468442" />
            <circle cx="28" cy="25.5" r="1.6" fill="#f5b0c8" />
          </g>
        );
      case 'waterfall_wall':
        return (
          <g>
            <rect x="10" y="11" width="28" height="16" rx="1.5" fill="#8a8073" />
            <rect x="19" y="16" width="10" height="14" fill="#68cbe0" />
            <rect x="9" y="29" width="30" height="7" rx="1.5" fill="#a69d91" />
            <rect x="11.5" y="30.5" width="25" height="3.5" fill="#3192ab" />
          </g>
        );
      case 'pergola_lounge':
        return (
          <g>
            <rect x="10" y="31" width="28" height="5" rx="1" fill="#9e744f" />
            <line x1="13" y1="14" x2="13" y2="32" stroke="#6b482c" strokeWidth="2.3" />
            <line x1="35" y1="14" x2="35" y2="32" stroke="#6b482c" strokeWidth="2.3" />
            <rect x="9" y="12" width="30" height="3" rx="1" fill="#7d5636" />
            <rect x="17" y="25" width="14" height="5" rx="1" fill="#e8e2d5" />
          </g>
        );
      case 'gazebo':
        return (
          <g>
            <polygon points="24,8 8,19 40,19" fill="#594538" />
            <line x1="13" y1="19" x2="13" y2="34" stroke="#6e4b30" strokeWidth="2.2" />
            <line x1="35" y1="19" x2="35" y2="34" stroke="#6e4b30" strokeWidth="2.2" />
            <rect x="10" y="33" width="28" height="4" rx="1" fill="#a9825a" />
          </g>
        );
      case 'bridge_arch':
        return (
          <g>
            <path d="M9 30 Q24 19 39 30" stroke="#875c38" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M10 24 Q24 13 38 24" stroke="#664327" strokeWidth="1.6" fill="none" />
            <line x1="14" y1="21" x2="14" y2="27" stroke="#664327" strokeWidth="1.5" />
            <line x1="24" y1="18" x2="24" y2="24" stroke="#664327" strokeWidth="1.5" />
            <line x1="34" y1="21" x2="34" y2="27" stroke="#664327" strokeWidth="1.5" />
          </g>
        );
      case 'bench_arbor':
        return (
          <g>
            <line x1="13" y1="12" x2="13" y2="35" stroke="#6e4b30" strokeWidth="2.2" />
            <line x1="35" y1="12" x2="35" y2="35" stroke="#6e4b30" strokeWidth="2.2" />
            <rect x="10" y="10" width="28" height="4" rx="1.5" fill="#4d7a3c" />
            <rect x="17" y="26" width="14" height="5" rx="1" fill="#9c6f48" />
          </g>
        );
      case 'house_patio':
        return (
          <g>
            <rect x="9" y="14" width="30" height="20" fill="#efeae0" stroke="#cbc2b3" strokeWidth="1" />
            <rect x="7" y="11" width="34" height="3.5" rx="1" fill="#3c4542" />
            <rect x="16" y="18" width="16" height="14" fill="#84a9b8" stroke="#3c4542" strokeWidth="1.2" />
            <line x1="24" y1="18" x2="24" y2="32" stroke="#3c4542" strokeWidth="1.2" />
          </g>
        );
      case 'path_tile':
        return (
          <g>
            <rect x="10" y="16" width="13" height="8" rx="1.5" fill="#cfc8b8" stroke="#9e9684" strokeWidth="1" />
            <rect x="25" y="23" width="13" height="8" rx="1.5" fill="#c2baaa" stroke="#9e9684" strokeWidth="1" />
          </g>
        );
      case 'stepping_stone':
        return (
          <g>
            <ellipse cx="18" cy="20" rx="7" ry="4.5" fill="#b5afa2" stroke="#857f73" strokeWidth="1" />
            <ellipse cx="29" cy="29" rx="7.5" ry="4.8" fill="#a8a295" stroke="#857f73" strokeWidth="1" />
          </g>
        );
      case 'bollard_light':
        return (
          <g>
            <rect x="21" y="15" width="6" height="21" rx="1" fill="#2b302e" />
            <rect x="21" y="17" width="6" height="4.5" fill="#ffd97d" />
            <circle cx="24" cy="19" r="6" fill="#ffd97d" opacity="0.25" />
          </g>
        );
      case 'boulder':
        return (
          <g>
            <polygon points="12,32 16,20 26,18 35,25 36,32" fill="#87847d" />
            <polygon points="24,33 28,25 37,26 39,33" fill="#6f6c66" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 48 48" className="h-10 w-10 shrink-0 rounded-xl bg-cream-100 p-1">
      {renderArt()}
    </svg>
  );
};
