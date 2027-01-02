import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ScrollReveal } from '@/components/home-motion';

const steps = [
  ['اختر اللوحة', 'طابق الحروف والأرقام وتحقّق من نوع اللوحة وموعد إغلاق المزاد'],
  ['راجع شروط الدخول', 'سجّل الدخول واطّلع على مبلغ التأمين المطلوب للمشاركة'],
  ['قدّم مزايدتك', 'راجع أعلى مزايدة والحد الأدنى للزيادة قبل تأكيد المبلغ'],
  ['تابع النتيجة', 'إذا رسا عليك المزاد، تابع تعليمات السداد ونقل الملكية من حسابك'],
];

export function HomeHowItWorks() {
  return (
    <section className="fbs-section bg-white" aria-labelledby="participation">
      <ScrollReveal className="fbs-frame grid gap-6 lg:gap-8" distance={12}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="participation" className="pf-type-h2 font-bold">كيف تشارك؟</h2>
          <Link href="/how-it-works" className="fbs-text-link shrink-0">
            دليل المشاركة <ArrowLeft size={18} />
          </Link>
        </div>
        <ol className="grid divide-y divide-line border-y border-line lg:grid-cols-4 lg:divide-y-0">
          {steps.map(([title, description], index) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-4 py-4 sm:py-6 lg:flex lg:flex-col lg:items-start lg:gap-3 lg:px-4 lg:text-start">
              <span className="font-norwester text-xl text-bronze" dir="ltr" aria-hidden="true">0{index + 1}</span>
              <div>
                <h3 className="pf-type-h3 font-semibold">{title}</h3>
                <p className="pf-type-body mt-1 text-ink-soft">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </ScrollReveal>
    </section>
  );
}
