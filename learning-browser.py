from pathlib import Path
from selenium import webdriver
from selenium.webdriver.support.ui import WebDriverWait
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
import sys

opts=webdriver.FirefoxOptions()
opts.add_argument('-headless')
url=Path('Skyfall.html').resolve().as_uri()
if '--source' in sys.argv:
    server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
    Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/index.html'
with webdriver.Firefox(options=opts) as browser:
    browser.set_page_load_timeout(240)
    browser.get(url)
    def js(code):
        return browser.execute_script('const $=id=>document.getElementById(id);'+code)
    js('play(false)')
    print(js('return $("saveState").textContent'),flush=True)
    start=js('return +$("gen").textContent')
    browser.refresh()
    js('play(false);$("learnOpen").click()')
    assert js('return +$("gen").textContent')==start+1
    assert js('return $("reviewTable").querySelectorAll("tr").length')==17
    assert js('return $("ancestry").textContent.includes("#")')
    print(js('return $("learnSummary").textContent'),flush=True)
    js('$("examFull").click();$("examStop").click()')
    assert js('return $("examStop").disabled')
    js('$("examQuick").click()')
    WebDriverWait(browser,300).until(lambda b: js('return $("examStop").disabled'))
    print(js('return $("examStatus").textContent'),flush=True)
    assert js('return $("examBar").value')==100
    assert js('return +$("gen").textContent')==start+1
    js('$("learning").close();$("inspect3d").click()')
    print(js('return $("intercept").textContent'),flush=True)
    assert js('return $("intercept").textContent.length>0')
    assert js('''return interceptEstimate([{reading:{
      clock:1,system:{disagreement:0},nav:{y:100,v:0},
      radar:{x:2,y:106.7,z:0,u:1,v:-10,w:0,span:2,stamp:1}
    }}],0).label.includes("Low confidence")''')
