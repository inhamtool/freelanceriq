using System;
using System.IO;
using System.Diagnostics;

class Launcher {
    static int Main(string[] args) {
        try {
            Directory.SetCurrentDirectory(AppDomain.CurrentDomain.BaseDirectory);
            bool check = args.Length == 1 && args[0] == "--check";
            if (args.Length != 0 && !check) throw new Exception("Usage: FreelancerIQ.exe [--check]");
            foreach (string path in new [] { "run_freelanceriq.py", @".venv\Scripts\python.exe", ".env", "frontend/node_modules/vite/bin/vite.js", "upwork scrapper/node_modules/cheerio/package.json" })
                if (!File.Exists(path)) throw new Exception("Missing " + path);
            var start = new ProcessStartInfo(Path.GetFullPath(@".venv\Scripts\python.exe"),
                check ? "-c \"import uvicorn, flask, flask_cors, httpx, google.genai; print('Python imports passed')\"" : "run_freelanceriq.py");
            start.UseShellExecute = false;
            using (var app = Process.Start(start)) {
                app.WaitForExit();
                return app.ExitCode;
            }
        } catch (Exception e) {
            Console.Error.WriteLine(e.Message + " See README.md, First installation.");
            return 1;
        }
    }
}
