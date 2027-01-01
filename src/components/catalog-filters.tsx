'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Coins, Hash, MapPin, ArrowUpDown, X, Search, Check, SlidersHorizontal } from 'lucide-react';
import { letterPatterns, numberPatterns, pricePresets, splitValues } from '@/modules/marketplace/catalog-filtering';
import { useCatalogNavigation } from './catalog-navigation';
import styles from './catalog-filters.module.css';

const fields = ['sort','minPrice','maxPrice','priceRange','lettersPattern','numbersPattern','digitsCount','city'] as const;
type Field = typeof fields[number];
type Draft = Partial<Record<Field,string>>;
export function catalogFilterKey(query: Record<string,string>) {
  return fields.map(field => query[field] ?? '').join('|');
}

function initialDraft(query: Record<string,string>) {
  return Object.fromEntries(fields.filter(field=>query[field]).map(field=>[field,query[field]])) as Draft;
}
function choiceCount(draft: Draft) {
  return Number(!!(draft.priceRange || draft.minPrice || draft.maxPrice)) +
    splitValues(draft.lettersPattern).length + splitValues(draft.numbersPattern).length +
    Number(!!draft.digitsCount) + splitValues(draft.city).length + Number(!!draft.sort && draft.sort !== 'newest');
}

export function CatalogFilters({ initialQuery, cities, currentPath, onClose }: {
  initialQuery: Record<string,string>;
  cities: { id: string; name_ar: string }[];
  types: { id: string; name_ar: string }[];
  currentPath: string;
  onClose: () => void;
}) {
  const navigate = useCatalogNavigation();
  const [draft,setDraft] = useState<Draft>(()=>initialDraft(initialQuery));
  const [expanded,setExpanded] = useState<string | null>('price');
  const [citySearch,setCitySearch] = useState('');
  const citiesVisible = useMemo(()=>cities.filter(city=>city.name_ar.includes(citySearch.trim())),[cities,citySearch]);
  const priceInvalid = (draft.minPrice !== undefined && draft.minPrice !== '' && (!Number.isFinite(Number(draft.minPrice)) || Number(draft.minPrice)<0)) ||
    (draft.maxPrice !== undefined && draft.maxPrice !== '' && (!Number.isFinite(Number(draft.maxPrice)) || Number(draft.maxPrice)<0)) ||
    (!!draft.minPrice && !!draft.maxPrice && Number(draft.minPrice)>Number(draft.maxPrice));
  const count = choiceCount(draft);
  function update(values: Draft) { setDraft(previous=>({...previous,...values})); }
  function toggle(field: Field,id: string) {
    setDraft(previous=>{
      const list = splitValues(previous[field]);
      return {...previous,[field]:(list.includes(id)?list.filter(value=>value!==id):[...list,id]).join(',')};
    });
  }
  function apply() {
    if (priceInvalid) return;
    const next = new URLSearchParams(window.location.search);
    for(const field of fields) {
      const value = draft[field];
      if (value && !(field==='sort' && value==='newest')) next.set(field,value);
      else next.delete(field);
    }
    next.delete('page');
    const query = next.toString();
    navigate(query ? `${currentPath}?${query}` : currentPath);
    onClose();
  }
  const sections = [
    { id:'price',label:'نطاق السعر',icon:Coins,summary:draft.priceRange ? pricePresets.find(p=>p.id===draft.priceRange)?.label : draft.minPrice || draft.maxPrice ? [draft.minPrice,draft.maxPrice].filter(Boolean).join(' – ') : undefined },
    { id:'letters',label:'نمط الحروف',icon:Hash,summary:splitValues(draft.lettersPattern).length ? `${splitValues(draft.lettersPattern).length} مختار` : undefined },
    { id:'numbers',label:'الأرقام والخانات',icon:Hash,summary: draft.digitsCount ? `${draft.digitsCount} خانات` : splitValues(draft.numbersPattern).length ? `${splitValues(draft.numbersPattern).length} مختار`:undefined },
    { id:'cities',label:'المدينة',icon:MapPin,summary:splitValues(draft.city).length ? `${splitValues(draft.city).length} مختار`:undefined },
  ];
  return (
    <div className={styles.panel}>
      <header className={styles.header}>
        <div className={styles.heading}><SlidersHorizontal size={19} aria-hidden="true"/><h2 className="pf-type-h3 font-bold">تصفية اللوحات</h2></div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="إخفاء الفلاتر"><X size={20}/></button>
      </header>
      <div className={styles.body}>
        <div className={styles.sort}>
          <div className={styles.sectionHeading}><ArrowUpDown size={16} aria-hidden="true"/> ترتيب حسب</div>
          <div className={styles.sortOptions}>
            {[['newest','الأحدث'],['price_asc','الأقل سعراً'],['price_desc','الأعلى سعراً']].map(([id,label])=>
              <button type="button" key={id} aria-pressed={(draft.sort||'newest')===id} onClick={()=>update({sort:id})}>{label}</button>
            )}
          </div>
        </div>
        {sections.map(({id,label,icon:Icon,summary})=>{
          const open = expanded===id;
          return <section key={id} className={styles.section}>
            <button type="button" className={styles.sectionToggle} aria-expanded={open} aria-controls={`filter-${id}`} onClick={()=>setExpanded(open?null:id)}>
              <Icon size={18} aria-hidden="true"/><span>{label}{summary&&<small>{summary}</small>}</span><ChevronDown size={17} className={styles.chevron}/>
            </button>
            {open&&<div className={styles.sectionBody} id={`filter-${id}`}>
              {id==='price'&&<>
                <div className={styles.priceFields}>
                  <label>من (ريال)<input type="number" inputMode="decimal" min="0" value={draft.minPrice??''} placeholder="0" onChange={e=>update({minPrice:e.target.value,priceRange:''})}/></label>
                  <label>إلى (ريال)<input type="number" inputMode="decimal" min="0" value={draft.maxPrice??''} placeholder="بدون حد" onChange={e=>update({maxPrice:e.target.value,priceRange:''})}/></label>
                </div>
                <label className={styles.range}>الحد الأعلى
                  <span>{draft.maxPrice ? Number(draft.maxPrice).toLocaleString('en-US') : 'بدون حد'}</span>
                  <input type="range" aria-label="الحد الأقصى للسعر بالريال" min={15000} max={1000000} step={5000} value={Math.min(1000000,Math.max(15000,Number(draft.maxPrice)||1000000))} onChange={e=>update({maxPrice:e.target.value,priceRange:''})}/>
                </label>
                {priceInvalid&&<p className={styles.error} role="alert">تأكد أن الحد الأدنى لا يتجاوز الحد الأعلى.</p>}
                <div className={styles.options}>
                  {pricePresets.map(p=><button key={p.id} type="button" aria-pressed={draft.priceRange===p.id} className={styles.option} onClick={()=>update({priceRange:draft.priceRange===p.id?'':p.id,minPrice:'',maxPrice:''})}><span>{p.label}</span>{draft.priceRange===p.id&&<Check size={16}/>}</button>)}
                </div>
              </>}
              {id==='letters'&&<div className={styles.options}>{letterPatterns.map(p=><label className={styles.choice} key={p.id}><input type="checkbox" checked={splitValues(draft.lettersPattern).includes(p.id)} onChange={()=>toggle('lettersPattern',p.id)}/><span>{p.label}</span><bdi>{p.hint}</bdi></label>)}</div>}
              {id==='numbers'&&<>
                <div className={styles.sectionHeading}>عدد الخانات</div>
                <div className={styles.digits}>{[1,2,3,4].map(n=><button key={n} type="button" aria-label={`${n} خانات`} aria-pressed={draft.digitsCount===String(n)} onClick={()=>update({digitsCount:draft.digitsCount===String(n)?'':String(n)})}>{n}</button>)}</div>
                <div className={styles.options}>{numberPatterns.map(p=><label className={styles.choice} key={p.id}><input type="checkbox" checked={splitValues(draft.numbersPattern).includes(p.id)} onChange={()=>toggle('numbersPattern',p.id)}/><span>{p.label}</span><bdi>{p.hint}</bdi></label>)}</div>
              </>}
              {id==='cities'&&<>
                <div className={styles.search}><Search size={16}/><input aria-label="البحث عن مدينة" value={citySearch} onChange={e=>setCitySearch(e.target.value)} placeholder="ابحث عن مدينة"/></div>
                <div className={styles.cityList}>{citiesVisible.map(city=><label className={styles.choice} key={city.id}><input type="checkbox" checked={splitValues(draft.city).includes(city.name_ar)} onChange={()=>toggle('city',city.name_ar)}/><span>{city.name_ar}</span></label>)}{!citiesVisible.length&&<p>لا توجد مدينة مطابقة</p>}</div>
              </>}
            </div>}
          </section>;
        })}
      </div>
      <footer className={styles.footer}>
        <button className={styles.reset} type="button" onClick={()=>{setDraft({});setCitySearch('');}}><RotateCcw size={15}/> مسح</button>
        <button type="button" className={styles.apply} disabled={priceInvalid} onClick={apply}>تطبيق الفلاتر {count>0&&<span>{count}</span>}</button>
      </footer>
    </div>
  );
}
