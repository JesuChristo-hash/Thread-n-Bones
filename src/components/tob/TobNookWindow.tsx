/**
 * Caverns of Tob: the Becoming Nook: implants in and out.
 */
import {
  CYBERNETIC_DEFS, type TobActor, type TobGameState, getCyberneticLicenseCost, getInstalledCybernetics,
  getUsedLicensePoints, hasCybernetic, performInstallCybernetic, performRedeemCreditWedge,
  performUninstallCybernetic,
} from '../../utils/tobEngine';
import { ALL_CYBERNETICS, ModalPixelIcon } from './tobScreenShared';

interface TobNookWindowProps {
  setShowNook: (v: boolean | ((open: boolean) => boolean)) => void;
  p: TobActor;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
}

export function TobNookWindow({ setShowNook, p, applyUpdate }: TobNookWindowProps) {
  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
      onClick={() => setShowNook(false)}
    >
      <div
        className="w-[680px] max-h-[540px] bg-[#06151c] border border-[#22d3ee] p-5 flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1b4a59] pb-2">
          <div className="flex items-center gap-2">
            <ModalPixelIcon id="nook" size={26} />
            <div>
              <span className="text-base font-bold tracking-[0.14em] text-[#67e8f9]">
                BECOMING NOOK &middot; CHROME SURGICAL POD
              </span>
              <span className="ml-3 text-xs text-[#38bdf8]">Water: {p.waterDrams}$</span>
              <span className="ml-3 text-xs text-[#fde047]">
                License: {getUsedLicensePoints(getInstalledCybernetics(p))}/{p.licenseTier ?? 4}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowNook(false)}
            className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC / N] CLOSE
          </button>
        </div>

        {p.genotype !== 'truekin' ? (
          <div className="p-4 border border-[#7f1d1d] bg-[#1c0c0f] text-xs text-[#fecaca] space-y-1.5">
            <div className="font-bold uppercase tracking-wider text-[#f87171]">
              ARISTOCRAT GENOME NOT DETECTED
            </div>
            <div>
              The chrome surgical cradles retract behind frosted glass. Only True Kin arcology stock may integrate cybernetic wedges in a Becoming Nook.
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-1">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#9ec2cb]">
              <span>Install looted implants for free or fabricate for 30$ (subject to License Tier).</span>
              {p.inventory.find((it) => it.isCreditWedge) && (
                <button
                  type="button"
                  onClick={() => {
                    const cw = p.inventory.find((it) => it.isCreditWedge);
                    if (cw) applyUpdate((prev) => performRedeemCreditWedge(prev, cw.id));
                  }}
                  className="px-2.5 py-1 border border-[#fde047] bg-[#2a2208] hover:bg-[#3f330c] text-[#fef08a] text-[10px] font-bold uppercase cursor-pointer shrink-0"
                >
                  Redeem Credit Wedge (+2 License)
                </button>
              )}
            </div>
            {ALL_CYBERNETICS.map((cid) => {
              const def = CYBERNETIC_DEFS[cid];
              const owned = hasCybernetic(p, cid);
              const wedge = p.inventory.find((it) => it.cyberneticId === cid);
              const licCost = getCyberneticLicenseCost(cid);
              const licUsed = getUsedLicensePoints(getInstalledCybernetics(p));
              const licMax = p.licenseTier ?? 4;
              const licOk = licUsed + licCost <= licMax;
              const canInstallWedge = !owned && Boolean(wedge) && licOk;
              const canFabricate = !owned && !wedge && licOk && p.waterDrams >= 30;
              return (
                <div
                  key={cid}
                  className={`p-2.5 border flex items-center justify-between gap-3 ${
                            owned
                              ? 'bg-[#0b241b] border-[#4ade80]/70'
                              : 'bg-[#0b1a20] border-[#244e59]'
                          }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-bold ${owned ? 'text-[#86efac]' : 'text-[#67e8f9]'}`}>
                        {def.name}
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#1f444f] text-[#94a3b8] shrink-0">
                        {def.slot}
                      </span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 bg-[#061013] border border-[#3a3314] text-[#fde047] shrink-0">
                        Lic {licCost}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#9ec2cb] mt-0.5">{def.summary}</div>
                  </div>
                  {owned ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2.5 py-1.5 border border-[#4ade80]/50 bg-[#0a1f18] text-[#86efac] text-[10px] font-bold uppercase shrink-0">
                        Installed
                      </span>
                      <button
                        type="button"
                        onClick={() => applyUpdate((prev) => performUninstallCybernetic(prev, cid))}
                        className="px-2.5 py-1.5 border border-[#475569] bg-[#0f172a] hover:bg-[#1e293b] text-[#cbd5e1] text-[10px] font-bold uppercase cursor-pointer shrink-0"
                        title="Extract implant intact into your pack and free License points"
                      >
                        Extract
                      </button>
                    </div>
                  ) : wedge ? (
                    <button
                      type="button"
                      disabled={!canInstallWedge}
                      onClick={() => applyUpdate((prev) => performInstallCybernetic(prev, cid, wedge.id))}
                      className={`px-3 py-1.5 border text-[10px] font-bold uppercase shrink-0 ${
                                canInstallWedge
                                  ? 'border-[#22d3ee] bg-[#0e3240] hover:bg-[#164b60] text-[#a5f3fc] cursor-pointer'
                                  : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                              }`}
                    >
                      {licOk ? 'Install Wedge' : `Need Lic ${licCost}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canFabricate}
                      onClick={() => applyUpdate((prev) => performInstallCybernetic(prev, cid))}
                      className={`px-3 py-1.5 border text-[10px] font-bold uppercase shrink-0 ${
                                canFabricate
                                  ? 'bg-[#173640] hover:bg-[#1f4a57] border-[#38bdf8] text-[#e0f2fe] cursor-pointer'
                                  : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                              }`}
                    >
                      {licOk ? 'Fabricate (30$)' : `Need Lic ${licCost}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
