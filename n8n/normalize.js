const number = v => {
 const s=String(v??'').replace(/\s|PLN|zł/gi,'').replace(',','.')
 if(!/^-?\d+(\.\d+)?$/.test(s)) throw Error('Invalid numeric field')
 return Number(s)
}
const rules=[
 [/tauron|energa|pge|enea/i,'electricity'],[/pgnig|gazown/i,'gas'],[/mpwik|wodoci/i,'water'],[/play|orange|t-mobile|plus gsm/i,'mobile'],[/upc|vectra|netia/i,'internet'],[/veolia|spółdzielnia/i,'housing'],[/netflix|spotify/i,'subscriptions']
]
const transactions=[]
for(const {json:r} of $input.all()){
 if(!Object.keys(r).length) continue
 const bolt=!!r.ride_date
 const date=String(r.ride_date||r.issue_date||'').trim().replace(/^(\d{2})\.(\d{2})\.(\d{4})$/,'$3-$2-$1')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid date')
 if(date<'2026-01-01')continue
 if(String(r.currency||'PLN').trim().toUpperCase()!=='PLN')throw Error('Unexpected currency')
 const provider=bolt?'Bolt':String(r.seller_name||'—').trim()
 const type=bolt?'bolt':'invoice'
 transactions.push({id:type+'-'+(r.row_number??transactions.length),type,date,provider,
 reference:String((bolt?r.pickup_time:r.doc_number)??'').trim(),
 category:bolt?'bolt':rules.find(([re])=>re.test(provider))?.[1]||'other',
 amount:number(r.total_gross),distanceKm:bolt&&String(r.distance_km??'').trim()?number(String(r.distance_km).replace(/km$/i,'')):null})
}
return [{json:{currency:'PLN',transactions}}]
