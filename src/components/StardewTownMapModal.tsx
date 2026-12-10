import React, { useMemo, useState } from 'react';
import {
  Bike,
  BookOpen,
  Car,
  Coffee,
  Cross,
  DoorOpen,
  GraduationCap,
  Home,
  MapPin,
  Navigation,
  Search,
  ShoppingBag,
  Users,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { TOWN_BUILDINGS, TOWN_RESIDENTS } from '../data/townWorldData';
import type { LanguageCode, TownBuildingCategory, TownBuildingSpec, TownResidentSpec } from '../types';

interface StardewTownMapModalProps {
  isOpen: boolean;
  language: LanguageCode;
  enteredBuildingId: string | null;
  playerWorldX: number;
  playerWorldZ: number;
  onClose: () => void;
  onTeleportToBuilding: (buildingId: string, enterInside: boolean) => void;
  onSelectResident?: (resident: TownResidentSpec) => void;
}

function getCategoryIcon(category: TownBuildingCategory) {
  switch (category) {
    case 'school':
      return GraduationCap;
    case 'hospital':
      return Cross;
    case 'moto_workshop':
      return Bike;
    case 'car_garage':
      return Car;
    case 'cafe':
      return Coffee;
    case 'bakery':
      return Utensils;
    case 'market':
      return ShoppingBag;
    case 'library':
      return BookOpen;
    case 'lab':
      return Wrench;
    case 'residence':
    default:
      return Home;
  }
}

function getCategoryLabel(category: TownBuildingCategory, language: LanguageCode): string {
  const idMap: Record<TownBuildingCategory, string> = {
    residence: 'Rumah Warga',
    school: 'Sekolah',
    hospital: 'Rumah Sakit',
    moto_workshop: 'Bengkel Motor',
    car_garage: 'Bengkel Mobil',
    cafe: 'Kafe & Kedai',
    bakery: 'Toko Roti',
    market: 'Pasar & Toko',
    library: 'Perpustakaan',
    lab: 'Bengkel & Lab',
  };
  const enMap: Record<TownBuildingCategory, string> = {
    residence: 'Residence',
    school: 'School',
    hospital: 'Hospital',
    moto_workshop: 'Moto Shop',
    car_garage: 'Auto Garage',
    cafe: 'Cafe',
    bakery: 'Bakery',
    market: 'Market',
    library: 'Library',
    lab: 'Tech Lab',
  };
  return language === 'id' ? idMap[category] : enMap[category];
}

export const StardewTownMapModal: React.FC<StardewTownMapModalProps> = ({
  isOpen,
  language,
  enteredBuildingId,
  playerWorldX,
  playerWorldZ,
  onClose,
  onTeleportToBuilding,
  onSelectResident,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    () => enteredBuildingId || TOWN_BUILDINGS[0]?.id || 'school',
  );
  const [sideTab, setSideTab] = useState<'building' | 'residents'>('building');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedBuilding: TownBuildingSpec = useMemo(
    () => TOWN_BUILDINGS.find((b) => b.id === selectedId) ?? TOWN_BUILDINGS[0],
    [selectedId],
  );

  const buildingResidents = useMemo(
    () =>
      TOWN_RESIDENTS.filter(
        (r) => r.workBuildingId === selectedBuilding.id || r.homeBuildingId === selectedBuilding.id,
      ),
    [selectedBuilding.id],
  );

  const filteredResidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TOWN_RESIDENTS;
    return TOWN_RESIDENTS.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.roleId.toLowerCase().includes(q) ||
        r.roleEn.toLowerCase().includes(q) ||
        r.outfit.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const heroMapX = Math.max(5, Math.min(95, ((playerWorldX + 42) / 86) * 100));
  const heroMapY = Math.max(8, Math.min(92, ((playerWorldZ + 25) / 50) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090E]/90 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-2xl border-2 border-[#D97706]/45 bg-[#121722] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Wooden Stardew Map Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#1B2232] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-amber-100 leading-tight">
                {language === 'id'
                  ? 'Peta Kota Harapan — 15 Bangunan & 50 Warga'
                  : 'Harapan Town Map — 15 Buildings & 50 Townsfolk'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {language === 'id'
                  ? 'Klik bangunan untuk melompat cepat atau masuk ke interior lengkapnya'
                  : 'Click any building to fast-travel or enter its furnished interior'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 bg-[#0D1017] p-2 text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close map"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Map Canvas + Building/Resident Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
          {/* Left Illustrated Stardew Map */}
          <div className="lg:col-span-7 p-4 bg-[#0D111A] flex flex-col justify-center">
            <div className="relative w-full aspect-[16/10] rounded-xl border-4 border-[#92400E] bg-[#4D8B46] overflow-hidden shadow-inner select-none">
              {/* Soft Rolling North Hill / Meadow */}
              <div className="absolute inset-x-0 top-0 h-[18%] bg-[#3B7336] border-b border-[#65A30D]/40" />

              {/* Decorative Parks & Trees Patches */}
              <div className="absolute left-[4%] top-[8%] w-[18%] h-[16%] rounded-full bg-[#366A31]/80" />
              <div className="absolute right-[5%] top-[7%] w-[20%] h-[17%] rounded-full bg-[#366A31]/80" />
              <div className="absolute left-[6%] bottom-[6%] w-[22%] h-[15%] rounded-full bg-[#366A31]/80" />

              {/* Main East-West Town Road */}
              <div className="absolute inset-x-0 top-[46%] h-[10%] bg-[#D6B88D] border-y-2 border-[#A6865B]" />

              {/* Main North-South Avenue */}
              <div className="absolute left-[47%] inset-y-0 w-[6%] bg-[#D6B88D] border-x-2 border-[#A6865B]" />

              {/* Central Town Plaza Fountain Roundabout */}
              <div className="absolute left-[50%] top-[51%] -translate-x-1/2 -translate-y-1/2 w-[13%] aspect-square rounded-full bg-[#E5C99F] border-2 border-[#9A7B50] flex items-center justify-center shadow">
                <div className="w-[46%] aspect-square rounded-full bg-[#38BDF8] border-2 border-[#E2E8F0]" />
              </div>

              {/* District Labels */}
              <span className="absolute left-3 top-2 text-[10px] font-bold uppercase tracking-wider text-amber-100/80 bg-[#1B3A19]/75 px-2 py-0.5 rounded">
                {language === 'id' ? 'Distrik Utara (Sekolah & RS)' : 'North Civic District'}
              </span>
              <span className="absolute left-3 bottom-2 text-[10px] font-bold uppercase tracking-wider text-amber-100/80 bg-[#1B3A19]/75 px-2 py-0.5 rounded">
                {language === 'id' ? 'Perumahan & Bengkel' : 'Homes & Workshops'}
              </span>

              {/* 15 Clickable Buildings */}
              {TOWN_BUILDINGS.map((b) => {
                const Icon = getCategoryIcon(b.category);
                const isSelected = selectedBuilding.id === b.id;
                const isHere = enteredBuildingId === b.id;

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(b.id);
                      setSideTab('building');
                    }}
                    style={{ left: `${b.mapX}%`, top: `${b.mapY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center cursor-pointer transition-transform ${
                      isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                    }`}
                    title={language === 'id' ? b.nameId : b.nameEn}
                  >
                    <div
                      style={{ backgroundColor: b.roofColor }}
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border-2 flex items-center justify-center text-white shadow-md ${
                        isHere
                          ? 'border-emerald-300 ring-2 ring-emerald-400'
                          : isSelected
                            ? 'border-amber-300 ring-2 ring-amber-400'
                            : 'border-[#FEF3C7]/90'
                      }`}
                    >
                      <Icon className="w-4 h-4 drop-shadow" />
                    </div>
                    <span
                      className={`mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap shadow ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#0F172A]/85 text-amber-50'
                      }`}
                    >
                      {language === 'id' ? b.nameId : b.nameEn}
                    </span>
                  </button>
                );
              })}

              {/* Hero Live Position Marker */}
              <div
                style={{ left: `${heroMapX}%`, top: `${heroMapY}%` }}
                className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
              >
                <div className="w-4 h-4 rounded-full bg-rose-500 border-2 border-white shadow-lg" />
                <span className="mt-0.5 rounded bg-rose-600 px-1 text-[8px] font-bold text-white uppercase">
                  {language === 'id' ? 'Kamu' : 'You'}
                </span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 px-1">
              <span>
                {enteredBuildingId
                  ? `${language === 'id' ? 'Di dalam' : 'Inside'}: ${TOWN_BUILDINGS.find((x) => x.id === enteredBuildingId)?.nameId ?? enteredBuildingId}`
                  : language === 'id'
                    ? 'Lokasi sekarang: Jalanan Kota Harapan'
                    : 'Current location: Town Street'}
              </span>
              <span>15 {language === 'id' ? 'Bangunan' : 'Buildings'} · 50 {language === 'id' ? 'Warga' : 'Townsfolk'}</span>
            </div>
          </div>

          {/* Right Inspector Panel */}
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#151A26] flex flex-col min-h-0">
            <div className="flex border-b border-white/10 bg-[#10141E]">
              <button
                type="button"
                onClick={() => setSideTab('building')}
                className={`flex-1 py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  sideTab === 'building'
                    ? 'border-amber-400 text-amber-300 bg-[#171D2B]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                {language === 'id' ? 'Info Bangunan' : 'Building Info'}
              </button>
              <button
                type="button"
                onClick={() => setSideTab('residents')}
                className={`flex-1 py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                  sideTab === 'residents'
                    ? 'border-amber-400 text-amber-300 bg-[#171D2B]'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                {language === 'id' ? '50 Warga Kota' : '50 Townsfolk'}
              </button>
            </div>

            {sideTab === 'building' ? (
              <div className="p-4 space-y-4 overflow-y-auto flex-1">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded bg-amber-500/20 border border-amber-500/35 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      {getCategoryLabel(selectedBuilding.category, language)}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {language === 'id' ? selectedBuilding.districtId : selectedBuilding.districtEn}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {language === 'id' ? selectedBuilding.nameId : selectedBuilding.nameEn}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {language === 'id'
                      ? `Dikelola oleh ${selectedBuilding.ownerName}. Masuk untuk melihat perabotan lengkap, barang kerja, dan catatan interaktif di dalamnya.`
                      : `Managed by ${selectedBuilding.ownerName}. Step inside to explore complete furnishings, equipment, and interactive notes.`}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onTeleportToBuilding(selectedBuilding.id, false);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0D1017] px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-sky-400" />
                    {language === 'id' ? 'Pergi ke Depan' : 'Go to Door'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTeleportToBuilding(selectedBuilding.id, true);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    {language === 'id' ? 'Masuk Bangunan' : 'Enter Interior'}
                  </button>
                </div>

                {/* Linked Residents */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <h4 className="text-xs font-semibold text-slate-300">
                    {language === 'id'
                      ? `Penghuni / Staf (${buildingResidents.length})`
                      : `Residents & Staff (${buildingResidents.length})`}
                  </h4>
                  {buildingResidents.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {language === 'id'
                        ? 'Warga sering berkumpul di sekitar tempat ini.'
                        : 'Townsfolk regularly gather around here.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                      {buildingResidents.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                style={{ backgroundColor: r.primaryColor }}
                                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                              />
                              <span className="text-xs font-semibold text-white truncate">
                                {r.name}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {language === 'id' ? r.roleId : r.roleEn}
                            </p>
                          </div>
                          <span className="text-[10px] rounded bg-white/5 px-1.5 py-0.5 text-slate-300 shrink-0">
                            {r.voiceActor}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 flex flex-col gap-3 flex-1 min-h-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === 'id'
                        ? 'Cari nama warga, dokter, montir, nenek...'
                        : 'Search citizen name, role, outfit...'
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0D1017] pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="overflow-y-auto space-y-1.5 pr-1 flex-1 max-h-[340px]">
                  {filteredResidents.map((r) => {
                    const targetBldg = r.workBuildingId || r.homeBuildingId || 'school';
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(targetBldg);
                          onTeleportToBuilding(targetBldg, false);
                          onSelectResident?.(r);
                          onClose();
                        }}
                        className="w-full text-left rounded-lg border border-white/10 bg-[#0D1017] hover:border-amber-400/50 hover:bg-[#192030] px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              style={{ backgroundColor: r.primaryColor }}
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/40"
                            />
                            <span className="text-xs font-semibold text-white truncate">
                              {r.name}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 truncate">
                            {language === 'id' ? r.roleId : r.roleEn} ·{' '}
                            <span className="text-amber-300/90">
                              {TOWN_BUILDINGS.find((b) => b.id === targetBldg)?.nameId ?? targetBldg}
                            </span>
                          </p>
                        </div>
                        <span className="text-[10px] text-sky-300 font-medium shrink-0">
                          {language === 'id' ? 'Kunjungi' : 'Visit'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
