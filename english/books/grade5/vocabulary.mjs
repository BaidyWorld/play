export const units = [
  {id:1, title:'周末活动', subtitle:'What do we do at the weekend?', cue:'go jogging, weekend, plan…'},
  {id:2, title:'健康生活', subtitle:'How do we stay healthy?', cue:'do exercise, habit, junk food…'},
  {id:3, title:'认识不同的国家', subtitle:'What do you know about different countries?', cue:'north, capital, museum…'},
  {id:4, title:'假期旅行', subtitle:"What's interesting about holidays?", cue:'mountain, cave, waterfall…'},
  {id:5, title:'有生命的事物', subtitle:'What are living things?', cue:'get sunlight, grow, living…'},
  {id:6, title:'保护地球', subtitle:'Why should we take care of the Earth?', cue:'rubbish, recycle, reduce…'},
  {id:7, title:'庆祝节日', subtitle:'How do we celebrate festivals?', cue:'celebrate, eve, eat mooncakes…'},
  {id:8, title:'音乐与感受', subtitle:'How does music make us feel?', cue:'fast, excited, feeling…'},
  {id:0, title:'专有名词', subtitle:'Proper nouns', cue:'China, France, UK…'}
];

// Both photographed Word list pages supply the wording, order and star markers.
const source = [
[1, `go jogging|ɡəʊ ˈdʒɒɡɪŋ|去慢跑|phrase
go fishing|ɡəʊ ˈfɪʃɪŋ|去钓鱼|phrase
do chores|duː tʃɔːz|做家务|phrase
watch TV|wɒtʃ ˌtiːˈviː|看电视|phrase
play with friends|pleɪ wɪð frendz|和朋友一起玩|phrase
have a picnic|hæv ə ˈpɪknɪk|野餐|phrase
*busy|ˈbɪzi|忙碌的
weekend|ˌwiːkˈend|周末
plan|plæn|计划
*early|ˈɜːli|早的
*catch|kætʃ|抓住
*any|ˈeni|任何
*robot|ˈrəʊbɒt|机器人
*sock|sɒk|袜子
*sweep|swiːp|打扫；清扫
warm up|wɔːm ʌp|热身|phrase
more ... than|mɔː ... ðən|超过；比……更……|phrase`],
[2, `do exercise|duː ˈeksəsaɪz|做运动|phrase
eat healthy food|iːt ˈhelθi fuːd|吃健康的食物|phrase
drink a lot of water|drɪŋk ə lɒt əv ˈwɔːtə|多喝水|phrase
get enough sleep|ɡet ɪˈnʌf sliːp|保证充足的睡眠|phrase
*strong|strɒŋ|强壮的
poster|ˈpəʊstə|海报
*about|əˈbaʊt|关于
habit|ˈhæbɪt|习惯
junk food|ˈdʒʌŋk ˌfuːd|垃圾食品|phrase
*must|mʌst|必须
less|les|更少的
*hard|hɑːd|难的
*try|traɪ|尝试
lie|laɪ|躺
stay|steɪ|保持；待；暂住
*ill|ɪl|生病的
a glass of|ə ɡlɑːs əv|一杯|phrase
Me too.|miː tuː|我也是。|sentence`],
[3, `north|nɔːθ|北方
south|saʊθ|南方
east|iːst|东方
west|west|西方
capital|ˈkæpɪtəl|首都
museum|mjuːˈziːəm|博物馆
palace|ˈpælɪs|王宫；宫殿
tourist|ˈtʊərɪst|游客
*visit|ˈvɪzɪt|参观；拜访
northwest|ˌnɔːθˈwest|西北
across|əˈkrɒs|穿过
fish and chips|ˌfɪʃ ən ˈtʃɪps|炸鱼薯条|phrase
popular|ˈpɒpjələ|流行的；受欢迎的
wine|waɪn|葡萄酒
on foot|ɒn fʊt|步行|phrase`],
[4, `mountain|ˈmaʊntɪn|山
cave|keɪv|洞穴
waterfall|ˈwɔːtəfɔːl|瀑布
hotel|həʊˈtel|酒店
*holiday|ˈhɒlədeɪ|假期
*will|wɪl|将；将要
soon|suːn|很快；马上
shall|ʃæl|（表示将来的可能性）将
high-speed train|ˌhaɪˈspiːd treɪn|高铁|phrase
explore|ɪkˈsplɔː|探索
pagoda|pəˈɡəʊdə|塔
cave house|keɪv haʊs|窑洞|phrase
*famous|ˈfeɪməs|著名的
deep-fried cake|ˌdiːpˈfraɪd keɪk|油炸糕|phrase
*wonderful|ˈwʌndəfəl|令人惊奇的；令人赞叹的
view|vjuː|景色；风景
It sounds great.|ɪt saʊndz ɡreɪt|听起来很棒。|sentence
I can't wait to go!|aɪ kɑːnt weɪt tə ɡəʊ|我等不及要去了！|sentence`],
[5, `get sunlight|ɡet ˈsʌnlaɪt|获取阳光|phrase
get food and water|ɡet fuːd ən ˈwɔːtə|获取食物和水|phrase
grow|ɡrəʊ|生长
change|tʃeɪndʒ|变化
*move|muːv|移动
living|ˈlɪvɪŋ|有生命的
non-living|ˌnɒnˈlɪvɪŋ|无生命的
thing|θɪŋ|东西
*air|eə|空气
by themselves|baɪ ðəmˈselvz|独自地；无需外力地|phrase
important|ɪmˈpɔːtənt|重要的
by itself|baɪ ɪtˈself|独自地；无需外力地|phrase
look around|lʊk əˈraʊnd|环顾|phrase`],
[6, `smoke|sməʊk|烟
*dirty|ˈdɜːti|脏的
rubbish|ˈrʌbɪʃ|垃圾
recycle|ˌriːˈsaɪkəl|回收利用
reduce|rɪˈdjuːs|减少
natural resources|ˈnætʃərəl rɪˈzɔːsɪz|自然资源|phrase
*call|kɔːl|把……叫作
wood|wʊd|木材
land|lænd|土地
*why|waɪ|为什么
*clean|kliːn|干净的
*hurt|hɜːt|伤害
factory|ˈfæktəri|工厂
*near|nɪə|在……附近
*those|ðəʊz|那些
turn off|tɜːn ɒf|关掉|phrase`],
[7, `*aunt|ɑːnt|阿姨；姑母；姨母；伯母；舅母；婶母
*uncle|ˈʌŋkəl|舅父；叔父；伯父；姑父；姨父
together|təˈɡeðə|一起
celebrate|ˈselɪbreɪt|庆祝
main|meɪn|主要的
eve|iːv|前夕
stocking|ˈstɒkɪŋ|长筒袜
visit relatives|ˈvɪzɪt ˈrelətɪvz|拜访亲戚；探亲|phrase
eat mooncakes|iːt ˈmuːnkeɪks|吃月饼|phrase
have a dragon boat race|hæv ə ˈdræɡən bəʊt reɪs|进行龙舟比赛|phrase
watch lanterns|wɒtʃ ˈlæntənz|赏花灯|phrase
next month|nekst mʌnθ|下个月|phrase
make jiaozi|meɪk ˈdʒaʊdzi|包饺子|phrase
watch a lion dance|wɒtʃ ə ˈlaɪən dɑːns|观看舞狮表演|phrase
have a big meal|hæv ə bɪɡ miːl|吃大餐|phrase
put up|pʊt ʌp|搭建；张贴；挂起|phrase`],
[8, `*fast|fɑːst|快的
*slow|sləʊ|慢的
*excited|ɪkˈsaɪtɪd|兴奋的
unhappy|ʌnˈhæpi|不开心的
*feel|fiːl|觉得；感到
feeling|ˈfiːlɪŋ|感情；情绪
relaxed|rɪˈlækst|放松的
person|ˈpɜːsən|人
imagination|ɪˌmædʒɪˈneɪʃən|想象；想象力
imagine|ɪˈmædʒɪn|想象
all over the world|ɔːl ˈəʊvə ðə wɜːld|世界各地|phrase`],
[0, `China|ˈtʃaɪnə|中国
France|frɑːns|法国
UK|ˌjuː ˈkeɪ|英国
Paris|ˈpærɪs|巴黎
the Eiffel Tower|ði ˌaɪfəl ˈtaʊə|埃菲尔铁塔
Big Ben|ˌbɪɡ ˈben|大本钟
Venice|ˈvenɪs|威尼斯
Italy|ˈɪtəli|意大利`]
];

export const entries = source.flatMap(([unit, text]) => text.split('\n').map((line, index) => {
  const [marked, ipa, meaning, type = 'word'] = line.split('|');
  const word = marked.replace(/^\*/, '');
  return {id:`u${unit}-${index+1}`,unit,word,ipa,meaning,type,note:'',speak:word,starred:marked.startsWith('*')};
}));
