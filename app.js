"use strict";
const $ = id => document.getElementById(id);
const won = n => Math.round(n).toLocaleString("ko-KR") + "원";
const yuan = n => "¥" + (Math.floor((Math.max(0,n) + 1e-9)*100)/100).toFixed(2);
let saved = [];
try { saved = JSON.parse(localStorage.getItem("sourcing-list-v1") || "[]"); if (!Array.isArray(saved)) saved = []; } catch (_) {}
function read() {
  return { price:+$("price").value, reviews:+$("reviews").value, fee:+$("fee").value,
    shipping:+$("shipping").value, rate:+$("rate").value, margin:+$("margin").value,
    vat:$("vat").checked, budget:+$("budget").value };
}
function valid() {
  return $("calcForm").checkValidity() && read().price > 0 && read().rate > 0;
}
function calculate(p, margin, s) {
  const fee = p*s.fee/100;
  // Anderson: VAT is 10% of the remaining contribution before VAT.
  const raw = p - fee - s.shipping - p*margin/100/(s.vat ? 0.9 : 1);
  return { raw, cost:Math.max(0,Math.round(raw)), fee, cny:Math.max(0,Math.round(raw))/s.rate };
}
function render() {
  if (!valid()) return;
  const s = read(), r = calculate(s.price,s.margin,s);
  const costText = r.raw < 0 ? "계산 불가" : won(r.cost);
  const yuanText = r.raw < 0 ? "—" : yuan(r.cny);
  $("costStat").textContent = $("costBig").textContent = costText;
  $("yuanStat").textContent = $("yuanBig").textContent = yuanText;
  const profit = r.raw < 0 ? 0 : (s.price-r.fee-s.shipping-r.cost)*(s.vat?0.9:1);
  $("profitStat").textContent = $("profitBig").textContent = r.raw < 0 ? "—" : won(profit);
  $("roasBig").textContent = profit > 0 ? (s.price*(s.vat?1.1:1)/profit*100).toLocaleString("ko-KR",{maximumFractionDigits:1})+"%" : "—";
  $("profitIndicator").textContent = r.raw < 0 ? "—" : profit >= 10000 ? "Good" : "SoSo";
  $("costNote").textContent = "목표 마진 " + s.margin + "% 기준";
  $("rateNote").textContent = "1위안 = " + won(s.rate);
  $("marginTag").textContent = "마진 " + s.margin + "% 기준";
  $("explain").textContent = r.raw < 0 ? "현재 비용 조건에서는 목표 마진을 달성할 수 없습니다." :
    "판매가 " + won(s.price) + "에서 목표 마진을 확보하려면 원가를 " + costText + " 이하로 잡으세요. 1688 환산은 원가 상한 ÷ " + s.rate + "입니다.";
  $("advice").textContent = "소싱 참고 · 1688에서는 " + yuanText + " 이하를 기준으로 검토하세요. 별도 수입비용이 있다면 매입가에서 차감해야 합니다.";
  $("baselineText").textContent = "기준 · 수수료 " + s.fee + "% · 배송비 " + won(s.shipping) + " · 마진 " + s.margin + "%";
  $("coupons").innerHTML = [0,10,20].map(d => {
    const p = Math.round(s.price*(1-d/100)), c = calculate(p,s.margin,s);
    return '<div class="card coupon"><h3>'+(d ? "쿠폰 "+d+"%" : "원래 판매가")+'</h3><small>'+won(p)+'</small><strong>'+(c.raw<0?"계산 불가":won(c.cost))+'</strong><p>1688 '+(c.raw<0?"—":yuan(c.cny))+'</p></div>';
  }).join("");
  const margins = [...new Set([30,35,40,45,50,s.margin])].sort((a,b)=>a-b);
  $("rows").innerHTML = margins.map(m => {
    const c=calculate(s.price,m,s);
    return '<tr class="'+(m===s.margin?"selected":"")+'"><td>'+m+'%</td><td>'+(c.raw<0?"계산 불가":won(c.cost))+'</td><td>'+(c.raw<0?"—":yuan(c.cny))+'</td></tr>';
  }).join("");
  $("details").innerHTML = [0,10,20].map(d => {
    const p=Math.round(s.price*(1-d/100)), c=calculate(p,s.margin,s);
    return '<p><b>쿠폰 '+d+'% · 판매가 '+won(p)+'</b><br>수수료 '+won(c.fee)+' · 배송비 '+won(s.shipping)+' · 목표이익 '+won(p*s.margin/100)+'<br>원가 상한 '+(c.raw<0?"달성 불가":won(c.cost))+'</p>';
  }).join("") + '<p>수수료 = 판매가 × 수수료율<br>부가세 = (판매가 − 원가 − 입출고·배송비 − 수수료) × 10%<br>마진 = 판매가 − 원가 − 입출고·배송비 − 수수료 − 부가세<br>원가 상한선 = 판매가 − 수수료 − 입출고·배송비 − (판매가 × 목표 마진율 ÷ 0.9)<br>손익분기 ROAS = 판매가 × 1.1 ÷ 마진 × 100%</p><p>위 식은 부가세 적용 기준입니다. 부가세를 끄면 0.9와 1.1 보정을 제외합니다. 원가 상한은 원 단위로 반올림하며, 개당 마진은 해당 원가에서 광고비·반품비 차감 전 이익입니다.</p>';
  const items = ["원가 상한선 " + costText + " 이하 사입처 확보",
    "테스트 예산 " + won(s.budget) + " 안에서 소액 테스트", "리스트에 저장해 후보 3개 이상 비교"];
  $("checkItems").replaceChildren(...items.map(t=>{const li=document.createElement("li");li.textContent=t;return li;}));
}
function renderSaved() {
  $("saved").innerHTML = saved.length ? '<div class="table-wrap"><table><thead><tr><th>판매가</th><th>리뷰</th><th>마진</th><th>원가 상한</th><th>1688</th></tr></thead><tbody>' +
    saved.map(x=>'<tr><td>'+won(+x.price)+'</td><td>'+(+x.reviews)+'</td><td>'+(+x.margin)+'%</td><td>'+won(+x.cost)+'</td><td>'+yuan(+x.cny)+'</td></tr>').join("")+'</tbody></table></div>' : '<p class="empty">아직 저장한 상품이 없습니다.</p>';
}
function persist() {
  try { localStorage.setItem("sourcing-list-v1",JSON.stringify(saved)); } catch (_) { $("status").textContent="브라우저 저장소를 사용할 수 없습니다."; }
  renderSaved();
}
function defaults(empty) {
  const values={price:empty?"":29900,reviews:empty?"":120,fee:10.8,shipping:2800,rate:300,margin:40,budget:100000};
  for (const [k,v] of Object.entries(values)) $(k).value=v;
  $("vat").checked=true;
  closeEditor();
  try { localStorage.removeItem("sourcing-settings-v1"); } catch (_) {}
  render();
}
const settingFields = [["fee","draftFee"],["shipping","draftShipping"],["margin","draftMargin"]];
function closeEditor() {
  $("settingsEditor").hidden=true;
  $("editSettings").textContent="수정";
  $("editSettings").setAttribute("aria-expanded","false");
  $("settingsError").textContent="";
  for (const [,draft] of settingFields) $(draft).disabled=true;
}
try {
  const stored=JSON.parse(localStorage.getItem("sourcing-settings-v1") || "null");
  if (stored && Number.isFinite(stored.fee) && stored.fee>=0 && stored.fee<=100 &&
      Number.isInteger(stored.shipping) && stored.shipping>=0 &&
      Number.isInteger(stored.margin) && stored.margin>=0 && stored.margin<=99) {
    for (const [key] of settingFields) $(key).value=stored[key];
  }
} catch (_) {}
$("editSettings").onclick=()=>{
  if ($("settingsEditor").hidden) {
    for (const [key,draft] of settingFields) {
      $(draft).value=$(key).value;
      $(draft).disabled=false;
    }
    $("settingsEditor").hidden=false;
    $("editSettings").textContent="완료";
    $("editSettings").setAttribute("aria-expanded","true");
    $("draftFee").focus();
  } else {
    for (const [,draft] of settingFields) {
      if (!$(draft).value || !$(draft).checkValidity()) {
        $("settingsError").textContent="각 항목에 올바른 숫자를 입력해 주세요.";
        $(draft).focus(); return;
      }
    }
    for (const [key,draft] of settingFields) $(key).value=$(draft).value;
    try { localStorage.setItem("sourcing-settings-v1",JSON.stringify({
      fee:+$("fee").value,shipping:+$("shipping").value,margin:+$("margin").value
    })); } catch (_) {}
    closeEditor(); render();
    $("editSettings").focus();
  }
};
$("showCriteria").onclick=()=>{
  $("criteria").open=!$("criteria").open;
  $("showCriteria").setAttribute("aria-expanded",String($("criteria").open));
};
$("criteria").addEventListener("toggle",()=>$("showCriteria").setAttribute("aria-expanded",String($("criteria").open)));
closeEditor();
$("calcForm").addEventListener("submit",e=>{e.preventDefault();render();});
$("calcForm").addEventListener("input",e=>{if (!settingFields.some(([,draft])=>draft===e.target.id)) render();});
$("example").onclick=()=>defaults(false);
$("reset").onclick=()=>{
  defaults(true);
  for (const id of ["costStat","yuanStat","profitStat","profitBig","roasBig","costBig","yuanBig"]) $(id).textContent="—";
  for (const id of ["costNote","rateNote","marginTag","explain","advice","coupons","rows","details","checkItems"]) $(id).textContent="";
};
$("save").onclick=()=>{
  if (!valid()) { $("calcForm").reportValidity(); return; }
  const s=read(), r=calculate(s.price,s.margin,s);
  if(r.raw<0){$("status").textContent="목표 마진을 달성할 수 없어 저장하지 않았습니다.";return;}
  saved.push({price:s.price,reviews:s.reviews,margin:s.margin,cost:r.cost,cny:r.cny});
  $("status").textContent="현재 결과를 저장했습니다.";persist();
};
$("clear").onclick=()=>{if(saved.length && confirm("저장한 소싱 리스트를 모두 삭제할까요?")){saved=[];persist();$("status").textContent="리스트를 삭제했습니다."; }};
$("copy").onclick=async()=>{
  if(!saved.length){$("status").textContent="복사할 결과가 없습니다.";return;}
  const t=["판매가\t리뷰 수\t마진(%)\t원가 상한(원)\t1688(위안)",...saved.map(x=>[x.price,x.reviews,x.margin,x.cost,Math.floor(x.cny*100)/100].join("\t"))].join("\n");
  try{await navigator.clipboard.writeText(t);$("status").textContent="표를 복사했습니다.";}catch(_){$("status").textContent="복사 권한이 없어 복사하지 못했습니다.";}
};
render();renderSaved();
