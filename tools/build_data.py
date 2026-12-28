"""Writes data/*.json from Engine B. Usage: python build_data.py moon.csv mars.csv pairs.csv [geonames.csv]"""
import csv, json, sys, os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data'); rd=lambda f:list(csv.DictReader(open(f)))
unix=lambda jd:round((float(jd)-2440587.5)*86400)
m=rd(sys.argv[1]); t=[unix(r['jd']) for r in m]; g=[b-a for a,b in zip(t,t[1:])]
assert all((int(b['cut'])-int(a['cut']))%38==1 for a,b in zip(m,m[1:])), "a crossing is missing"
rows=[','.join(map(str,g[i:i+508])) for i in range(0,len(g),508)]
open(D+'/moon.json','w').write('{"about":"Seconds between successive score-changing Moon crossings. JPL DE421, Lahiri. start is Unix time, first is the cut index 0-37.",\n"start":%d,"first":%s,"gaps":[\n%s\n]}\n'%(t[0],m[0]['cut'],',\n'.join(rows)))
s=rd(sys.argv[2]); ev=[[unix(r['jd']),int(r['cut'])+1 if r['dir']=='1' else (int(r['cut'])-1)%12+1] for r in s]
json.dump({"about":"Unix time and sidereal sign (1 = Aries) each time Mars changes sign","events":ev},open(D+'/mars.json','w'),separators=(',',':'))
p=rd(sys.argv[3]); K="varna vashya tara yoni maitri gana bhakoot nadi adjusted".split()
json.dump({"about":"Every groom segment against every bride segment, agreed by engines A and B. Order: "+' '.join(K),"pairs":[[float(r[k]) for k in K] for r in p]},open(os.path.join(D,'..','tests','pairs.json'),'w'),separators=(',',':'))
if len(sys.argv)>4:
    IN="New Delhi|Mumbai|Bengaluru|Ahmedabad|Chennai|Kolkata|Hyderabad|Pune|Jaipur|Surat|Lucknow|Kanpur|Nagpur|Indore|Thane|Bhopal|Visakhapatnam|Patna|Vadodara|Ghaziabad|Ludhiana|Agra|Nashik|Faridabad|Meerut|Rajkot|Varanasi|Srinagar|Aurangabad|Amritsar|Prayagraj|Ranchi|Coimbatore|Jabalpur|Gwalior|Vijayawada|Jodhpur|Madurai|Raipur|Kota|Guwahati|Chandigarh|Mysuru|Gurugram|Noida|Dehradun|Kochi|Thiruvananthapuram|Bhubaneswar|Mangaluru|Udaipur|Jammu|Jamshedpur|Dhanbad|Kolhapur|Hubballi|Tiruchirappalli|Salem|Warangal|Guntur|Panaji|Puducherry|Shimla|Shillong|Imphal|Siliguri|Bareilly|Aligarh|Gorakhpur|Jalandhar|Bikaner|Ajmer|Ujjain|Jamnagar|Bhavnagar|Kozhikode|Thrissur".split('|')
    ALT={"Bengaluru":"Bangalore","Mysuru":"Mysore","Prayagraj":"Allahabad","Gurugram":"Gurgaon","Kochi":"Cochin","Hubballi":"Hubli","Mangaluru":"Mangalore","Thiruvananthapuram":"Trivandrum","Panaji":"Goa"}
    WORLD="Dubai,United Arab Emirates,Asia/Dubai|Abu Dhabi,United Arab Emirates,Asia/Dubai|Doha,Qatar,Asia/Qatar|Kuwait City,Kuwait,Asia/Kuwait|Muscat,Oman,Asia/Muscat|Riyadh,Saudi Arabia,Asia/Riyadh|Manama,Bahrain,Asia/Bahrain|Singapore,Singapore,Asia/Singapore|Kuala Lumpur,Malaysia,Asia/Kuala_Lumpur|Hong Kong,Hong Kong,Asia/Hong_Kong|Tokyo,Japan,Asia/Tokyo|Bangkok,Thailand,Asia/Bangkok|Kathmandu,Nepal,Asia/Kathmandu|Colombo,Sri Lanka,Asia/Colombo|Dhaka,Bangladesh,Asia/Dhaka|London,United Kingdom,Europe/London|Birmingham,United Kingdom,Europe/London|Leicester,United Kingdom,Europe/London|Manchester,United Kingdom,Europe/London|Paris,France,Europe/Paris|Berlin,Germany,Europe/Berlin|Amsterdam,Netherlands,Europe/Amsterdam|Zurich,Switzerland,Europe/Zurich|Dublin,Ireland,Europe/Dublin|New York City,United States,America/New_York|Boston,United States,America/New_York|Atlanta,United States,America/New_York|Chicago,United States,America/Chicago|Houston,United States,America/Chicago|Dallas,United States,America/Chicago|Denver,United States,America/Denver|San Francisco,United States,America/Los_Angeles|San Jose,United States,America/Los_Angeles|Los Angeles,United States,America/Los_Angeles|Seattle,United States,America/Los_Angeles|Toronto,Canada,America/Toronto|Vancouver,Canada,America/Vancouver|Calgary,Canada,America/Edmonton|Sydney,Australia,Australia/Sydney|Melbourne,Australia,Australia/Melbourne|Perth,Australia,Australia/Perth|Brisbane,Australia,Australia/Brisbane|Auckland,New Zealand,Pacific/Auckland|Nairobi,Kenya,Africa/Nairobi|Johannesburg,South Africa,Africa/Johannesburg|Durban,South Africa,Africa/Johannesburg|Port Louis,Mauritius,Indian/Mauritius".split('|')
    G=list(csv.DictReader(open(sys.argv[4],encoding='utf-8-sig'))); out=[]; miss=[]
    NEAR={"Aurangabad":19.9,"Raipur":21.2,"Udaipur":24.6,"Gorakhpur":26.8,"Dallas":32.8,"Jodhpur":26.3,"Kota":25.2,"Srinagar":34.1,"Chandigarh":30.7,"Guntur":16.3,"Aligarh":27.9,"Boston":42.4,"Atlanta":33.7}   # namesakes: keep the big one
    def look(n,c,tz=None):
        names=[n]+([ALT[n]] if n in ALT else [])
        h=[r for r in G if r['country']==c and r['place_name'] in names] or [r for r in G if r['country']==c and any(x in r['alternate_names'].split('|') for x in names)]
        return sorted(h,key=lambda r:abs(float(r['latitude'])-NEAR[n])) if n in NEAR else h
    for n in IN:
        h=look(n,'India'); (out.append([n+(f" ({ALT[n]})" if n in ALT else ''),"India",round(float(h[0]['latitude']),2),round(float(h[0]['longitude']),2),"Asia/Kolkata"]) if h else miss.append(n))
    for l in WORLD:
        n,c,z=l.split(','); h=look(n,c); (out.append([n.replace(' City','') if n!='Kuwait City' else n,c,round(float(h[0]['latitude']),2),round(float(h[0]['longitude']),2),z]) if h else miss.append(n+','+c))
    out.append(["Amsterdam","Netherlands",52.37,4.89,"Europe/Amsterdam"]); miss.remove("Amsterdam,Netherlands")
    print("missing",miss,"found",len(out)); print([x for x in out if x[0].split(' (')[0] in('New Delhi','Mumbai','Bengaluru','San Jose','Birmingham','Salem','Aurangabad','London','Boston')])
    open(D+'/cities.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in out)+'\n]\n')
print({f:os.path.getsize(D+'/'+f) for f in os.listdir(D)})
