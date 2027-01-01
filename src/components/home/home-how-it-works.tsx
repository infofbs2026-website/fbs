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
      <ScrollReveal className="fbs-frame grid items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16" distance={12}>
        <div>
          <h2 id="participation" className="pf-type-h2 font-bold">كيف تشارك في المزاد؟</h2>
          <Link href="/how-it-works" className="fbs-text-link mt-2">
            دليل المشاركة <ArrowLeft size={18} />
          </Link>
        </div>
        <ol className="divide-y divide-line border-y border-line">
          {steps.map(([title, description], index) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-4 py-4 sm:py-6">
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
