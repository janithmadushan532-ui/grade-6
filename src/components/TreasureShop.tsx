import React from 'react';
import { ArrowLeft, Check, Gem, Heart, Shield, Sparkles } from 'lucide-react';
import { SHOP_ITEMS } from '../game/data/shop';
import { AudioManager } from '../game/systems/AudioManager';
import { SaveManager } from '../game/systems/SaveManager';
import { SaveData } from '../game/types';

interface TreasureShopProps {
  save: SaveData;
  onBack: () => void;
}

export const TreasureShop: React.FC<TreasureShopProps> = ({ save, onBack }) => {
  return (
    <div className="relative w-full h-full bg-[#091c13]/95 flex flex-col p-4 md:p-7 overflow-hidden pointer-events-auto">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              AudioManager.playClick();
              onBack();
            }}
            className="btn-adventure flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-950/90 border border-emerald-400/25 text-emerald-50 text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h1 className="font-display font-bold text-xl md:text-2xl text-amber-300">
              Treasure Shop
            </h1>
            <p className="text-xs text-emerald-100/70">
              Spend collected gems on Heart Upgrades, Starter Charms, and Hero Aura Trails
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm font-bold text-emerald-300 tabular-nums">
          <Gem className="w-4 h-4" />
          <span className="font-mono-num">{save.gems} Gems</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-4 overflow-y-auto custom-scroll content-start">
        {SHOP_ITEMS.map((item) => {
          const owned = save.purchasedShopItems.includes(item.id);
          const equipped =
            save.equippedAura === item.id || save.equippedCharm === item.id;
          const canAfford = save.gems >= item.cost;

          const Icon =
            item.category === 'upgrade'
              ? Heart
              : item.category === 'charm'
                ? Shield
                : Sparkles;

          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                equipped
                  ? 'bg-emerald-900/55 border-amber-400'
                  : 'bg-[#0e2419] border-emerald-400/20'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-white/15"
                    style={{ backgroundColor: `${item.color}28`, color: item.color }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200/70">
                    {item.category}
                  </span>
                </div>

                <h2 className="font-display font-bold text-base text-white">{item.name}</h2>
                <p className="text-xs text-emerald-100/75 leading-relaxed">{item.description}</p>
              </div>

              <button
                disabled={!owned && !canAfford}
                onClick={() => {
                  const ok = SaveManager.buyShopItem(item.id);
                  if (ok) AudioManager.playChest();
                }}
                className={`btn-adventure w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 ${
                  owned
                    ? item.category === 'upgrade'
                      ? 'bg-emerald-800/50 text-emerald-200 cursor-default'
                      : equipped
                        ? 'bg-amber-400 text-[#1c1006] cursor-pointer'
                        : 'bg-emerald-700 text-white cursor-pointer'
                    : canAfford
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#1c1006] cursor-pointer'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {owned ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>
                      {item.category === 'upgrade'
                        ? 'Active Forever'
                        : equipped
                          ? 'Equipped (Click to Unequip)'
                          : 'Equip'}
                    </span>
                  </>
                ) : (
                  <>
                    <Gem className="w-3.5 h-3.5" />
                    <span className="font-mono-num">Buy · {item.cost}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
