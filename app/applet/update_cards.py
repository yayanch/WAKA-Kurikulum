path = 'src/App.tsx'
with open(path, 'r') as f:
    content = f.read()

import re

pattern = re.compile(
    r'<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-3.5">\s*\[[\s\S]*?\n\s*\}\);\s*\}\)',
    re.MULTILINE
)

replacement = '''{(() => {
                const hasArticleImage = Boolean(activeHeroSlide?.gambar);
                const isHeroLight = hasArticleImage
                  ? false
                  : isHeroBackgroundLight(heroGradient, heroBgAvgColor);
                const opacityVal =
                  typeof heroGradient.opacity === 'number'
                    ? heroGradient.opacity
                    : 78;
                const alphaEdge = Math.max(0, Math.min(0.95, opacityVal / 100));
                const alphaMid = Math.max(0, alphaEdge - 0.06);
                const cardStyle = {
                  backgroundImage: hasArticleImage
                    ? 'linear-gradient(to right, rgba(9, 18, 33, 0.92), rgba(9, 18, 33, 0.72), rgba(9, 18, 33, 0.35))'
                    : `linear-gradient(to bottom right, ${hexToRgba(heroGradient.from, alphaEdge, DEFAULT_HERO_GRADIENT.from)}, ${hexToRgba(heroGradient.via, alphaMid, DEFAULT_HERO_GRADIENT.via)}, ${hexToRgba(heroGradient.to, alphaEdge, DEFAULT_HERO_GRADIENT.to)})`,
                };

                const cardsData = [
                  {
                    tab: 'kalender' as TabId,
                    title: 'Kalender Akademik',
                    metaId: 'badge-beranda-ta',
                    meta: `${kalenderAkademikData.length} Agenda`,
                    icon: CalendarDays,
                  },
                  {
                    tab: 'jadwal' as TabId,
                    title: 'Jadwal Pelajaran',
                    meta: `${jadwalPelajaranData.length} Jadwal`,
                    icon: Clock,
                  },
                  {
                    tab: 'staff' as TabId,
                    title: 'Staff Pengajar',
                    metaId: 'badge-beranda-staff',
                    meta: `${staffPengajarData.length} Guru Aktif`,
                    icon: UserCog,
                  },
                  {
                    tab: 'nilai' as TabId,
                    title: 'Hasil Ujian',
                    metaId: 'badge-beranda-drive',
                    meta: canViewHasilUjian
                      ? `${driveFolders.length} Folder`
                      : 'Arsip Ujian',
                    icon: FolderOpen,
                  },
                  {
                    tab: 'dokumen' as TabId,
                    title: 'Dokumen Kurikulum',
                    metaId: 'badge-beranda-dokumen',
                    meta: `${dokumenKurikulumData.length} Dokumen`,
                    icon: FileText,
                  },
                  {
                    tab: 'walikelas' as TabId,
                    title: 'Wali Kelas',
                    metaId: 'badge-beranda-walikelas',
                    meta: `${waliKelasData.length} Rombel`,
                    icon: Users,
                  },
                  {
                    tab: 'lainnya' as TabId,
                    title: 'Lain-lain',
                    metaId: 'badge-beranda-lainnya',
                    meta: `${lainnyaFolders.length} Folder`,
                    icon: FolderArchive,
                  },
                ];

                return (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-3.5">
                    {cardsData.map((card) => {
                      const CardIcon = card.icon;
                      return (
                        <a
                          key={card.tab}
                          href={TAB_PATHS[card.tab]}
                          onClick={(e) => {
                            e.preventDefault();
                            switchTab(card.tab);
                          }}
                          style={cardStyle}
                          className={`relative overflow-hidden cursor-pointer border rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-150 flex flex-col justify-between gap-3.5 group ${
                            isHeroLight
                              ? 'border-slate-300/80 text-slate-900'
                              : 'border-white/20 text-white'
                          }`}
                        >
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                isHeroLight
                                  ? 'bg-slate-900/10 text-slate-900'
                                  : 'bg-white/20 text-white backdrop-blur-sm'
                              }`}
                            >
                              <CardIcon className="w-5 h-5" />
                            </div>
                            <ArrowRight
                              className={`w-4 h-4 transition-all duration-150 shrink-0 ${
                                isHeroLight
                                  ? 'text-slate-600 group-hover:translate-x-0.5 group-hover:text-slate-900'
                                  : 'text-white/80 group-hover:translate-x-0.5 group-hover:text-white'
                              }`}
                            />
                          </div>
                          <div className="relative z-10 min-w-0">
                            <h3
                              className={`text-sm font-bold leading-snug truncate ${
                                isHeroLight ? 'text-slate-900' : 'text-white'
                              }`}
                            >
                              {card.title}
                            </h3>
                            <p
                              id={card.metaId}
                              className={`text-xs font-semibold mt-0.5 tabular-nums truncate ${
                                isHeroLight ? 'text-slate-700' : 'text-blue-100'
                              }`}
                            >
                              {card.meta}
                            </p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                );
              })()}'''

new_content, count = pattern.subn(replacement, content)
if count > 0:
    with open(path, 'w') as f:
        f.write(new_content)
    print(f'Successfully updated cards grid (replaced {count} occurrence)')
else:
    print('Pattern not matched')
