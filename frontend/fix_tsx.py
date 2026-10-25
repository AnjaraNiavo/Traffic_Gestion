import sys
with open(r"C:\Users\Anjara Niavo\Downloads\traffic_gestion\frontend\src\pages\TableauDeBord.tsx", "r", encoding="utf-8") as f:
    c = f.read()
    
# Find the first occurrence of </p> that's in the video name cell context
# We look for the pattern: 40 spaces + </p> which is the video name cell
old = "                                    </p>"
new = "                                    </div>\n                                    </p>"

count = c.count(old)
print(f"Found {count} occurrence(s) of the pattern")

if count > 0:
    c = c.replace(old, new, 1)  # Only replace first occurrence
    with open(r"C:\Users\Anjara Niavo\Downloads\traffic_gestion\frontend\src\pages\TableauDeBord.tsx", "w", encoding="utf-8") as f:
        f.write(c)
    print("Fixed first occurrence")
else:
    print("Pattern not found, searching for alternatives...")
    # Try to find any </p> in the tbody area
    idx = c.find("</tbody>")
    if idx > 0:
        print("Context around </tbody>: ", repr(c[idx-100:idx]))