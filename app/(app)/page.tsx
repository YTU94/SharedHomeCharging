import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Count available chargers
  const { count: chargerCount } = await supabase
    .from('chargers')
    .select('id', { count: 'exact', head: true })
    .eq('is_shared', true)

  return (
    <div className="flex flex-col gap-8">
      {/* Hero */}
      <div className="rounded-3xl bg-primary px-8 py-12 text-center text-primary-foreground">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/15 mb-5">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold mb-3 text-balance">家充共享平台</h1>
        <p className="text-primary-foreground/80 text-base max-w-md mx-auto leading-relaxed text-balance">
          共享您的家用充电桩，让邻居也能便捷低价充电。
          按电费结算，每度电额外获得 0.2~0.3 元服务费。
        </p>
        {chargerCount != null && chargerCount > 0 && (
          <p className="mt-4 text-sm text-primary-foreground/70">
            当前平台共有 <span className="font-bold text-primary-foreground">{chargerCount}</span> 个可用家充
          </p>
        )}
      </div>

      {/* Two main entry points */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Share */}
        <Link
          href={user ? '/share' : '/auth/login'}
          className="group flex flex-col gap-4 p-7 bg-card rounded-2xl border border-border shadow-sm hover:border-primary/40 hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center group-hover:bg-primary/10 transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="oklch(0.55 0.22 264)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground mb-1">共享家充</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              发布您的家用充电桩信息，设置可用时段和服务费，开始接受租用申请。
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-primary text-sm font-medium">
            <span>立即发布</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </Link>

        {/* Rent */}
        <Link
          href="/rent"
          className="group flex flex-col gap-4 p-7 bg-card rounded-2xl border border-border shadow-sm hover:border-accent/40 hover:shadow-md transition-all"
        >
          <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="oklch(0.67 0.18 165)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="6" width="22" height="13" rx="2" /><path d="M5 6V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" />
              <path d="M14 6V4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2" /><line x1="12" y1="11" x2="12" y2="15" /><line x1="10" y1="13" x2="14" y2="13" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground mb-1">租用家充</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              浏览附近的共享家充，按品牌、时段筛选，发起租用申请，低价充电。
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-accent text-sm font-medium">
            <span>查看列表</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </Link>
      </div>

      {/* How it works */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <h2 className="font-bold text-foreground text-lg mb-5">如何运作</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: '发布家充',
              desc: '填写充电桩信息、车位号、可用时段，开启共享',
            },
            {
              step: '02',
              title: '接受申请',
              desc: '租用方发起申请，您审核通过后双方建立联系',
            },
            {
              step: '03',
              title: '费用结算',
              desc: '按实际用电量结算，电费 + 每度 0.2~0.3 元服务费',
            },
          ].map(item => (
            <div key={item.step} className="flex flex-col gap-2">
              <span className="text-3xl font-bold text-border">{item.step}</span>
              <h3 className="font-semibold text-foreground">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Fee explanation */}
      <div className="bg-secondary rounded-2xl p-6">
        <h2 className="font-bold text-foreground text-lg mb-3">费用说明</h2>
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
            <p className="text-sm text-foreground/80 leading-relaxed">
              <span className="font-medium">电费</span>：按当地电网价格结算，由车主设定（如 0.6 元/度）
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
            <p className="text-sm text-foreground/80 leading-relaxed">
              <span className="font-medium">服务费</span>：车主额外收取 0.2~0.3 元/度，作为设备使用补偿
            </p>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />
            <p className="text-sm text-foreground/80 leading-relaxed">
              <span className="font-medium">示例</span>：充 30 度电，电费 0.6 + 服务费 0.25 = 0.85 元/度，共 25.5 元
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
