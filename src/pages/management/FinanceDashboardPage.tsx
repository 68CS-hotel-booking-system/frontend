import { Link } from 'react-router'
import { RevenueDashboard } from '@/features/finance'
import { PageHeader } from '@/shared/ui/PageHeader'

export function FinanceDashboardPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <PageHeader
        title="Doanh thu & hoa hồng"
        description="Theo dõi tiền khách đã thanh toán, doanh thu lưu trú hoàn thành và các khoản phân chia theo hợp đồng."
        extra={
          <nav aria-label="Điều hướng tài chính liên quan" className="flex flex-wrap items-center gap-4 text-xs">
            <Link to="/refunds" className="overview-inline-link min-h-[28px] inline-flex items-center">
              Hoàn tiền
            </Link>
            <Link to="/contracts" className="overview-inline-link min-h-[28px] inline-flex items-center">
              Hợp đồng hoa hồng
            </Link>
            <Link to="/reports" className="overview-inline-link min-h-[28px] inline-flex items-center">
              Báo cáo doanh thu
            </Link>
          </nav>
        }
      />
      <RevenueDashboard />
    </div>
  )
}
