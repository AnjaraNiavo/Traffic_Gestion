with open(r"C:\Users\Anjara Niavo\Downloads\traffic_gestion\frontend\src\pages\TableauDeBord.tsx", "r", encoding="utf-8") as f: c=f.read()
old = "                                    <div>\n                                    <p className=\"font-medium text-[#F5F5F5]\">"
new = "                                    </div>\n                                    <p className=\"font-medium text-[#F5F5F5]\">"
if old in c:
    c = c.replace(old, new)
    f2=open(r"C:\Users\Anjara Niavo\Downloads\traffic_gestion\frontend\src\pages\TableauDeBord.tsx","w",encoding="utf-8");f2.write(c);f2.close()
    print("Fixed!")
else:
    print("Pattern not found")