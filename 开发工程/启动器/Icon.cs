using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

static class IconBuilder
{
    static SolidBrush ColorOf(string hex) { return new SolidBrush(ColorTranslator.FromHtml("#" + hex)); }
    static void Star(Graphics g, float x, float y, float size) {
        GraphicsState state = g.Save();
        g.TranslateTransform(x,y);
        g.ScaleTransform(size,size);
        using (var star = new GraphicsPath()) {
            star.AddBezier(0,-1,.06f,-.16f,.16f,-.06f,.8f,0);
            star.AddBezier(.8f,0,.16f,.06f,.06f,.16f,0,1);
            star.AddBezier(0,1,-.06f,.16f,-.16f,.06f,-.8f,0);
            star.AddBezier(-.8f,0,-.16f,-.06f,-.06f,-.16f,0,-1);
            g.FillPath(Brushes.White,star);
        }
        g.Restore(state);
    }
    static byte[] Draw(int size) {
        using (Bitmap b = new Bitmap(1024,1024))
        using (Graphics g = Graphics.FromImage(b)) {
            g.ScaleTransform(4,4);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            using (GraphicsPath tile = new GraphicsPath()) {
                tile.AddArc(4,4,106,106,180,90);
                tile.AddArc(146,4,106,106,270,90);
                tile.AddArc(146,146,106,106,0,90);
                tile.AddArc(4,146,106,106,90,90);
                tile.CloseFigure();
                using (var sea = new LinearGradientBrush(new Point(48,0),new Point(179,256),
                    ColorTranslator.FromHtml("#102957"),ColorTranslator.FromHtml("#18BABA")))
                    g.FillPath(sea,tile);
                g.SetClip(tile);
            }
            using (var moon = new GraphicsPath()) {
                moon.AddBezier(96,29,36,27,28,113,84,124);
                moon.AddBezier(84,124,121,131,142,105,142,82);
                moon.AddBezier(142,82,101,116,55,65,96,29);
                g.FillPath(ColorOf("FFBEBA"),moon);
            }
            Star(g,161,50,18);
            Star(g,198,78,10);
            Star(g,41,144,8);
            g.FillEllipse(Brushes.White,112,54,6,6);
            g.FillEllipse(Brushes.White,205,39,4,4);
            g.FillPolygon(ColorOf("C5F3EF"),new[]{new Point(63,175),new Point(168,96),new Point(190,144)});
            g.FillPolygon(ColorOf("88D5E5"),new[]{new Point(168,96),new Point(156,158),new Point(190,144)});
            g.FillPolygon(ColorOf("F5FFFF"),new[]{new Point(32,150),new Point(144,180),new Point(75,208)});
            g.FillPolygon(Brushes.White,new[]{new Point(72,204),new Point(226,119),new Point(190,187)});
            using (var wave = new GraphicsPath()){
                wave.AddBezier(-15,188,89,250,141,137,271,185);
                wave.AddLine(271,185,271,272);
                wave.AddLine(271,272,-15,272);
                wave.CloseFigure();
                g.FillPath(ColorOf("20638B"),wave);
            }
            using (var crest = new Pen(ColorTranslator.FromHtml("#91F3E7"),7)) {
                crest.StartCap = crest.EndCap = LineCap.Round;
                g.DrawBezier(crest,34,207,109,226,155,163,222,186);
            }
            using (var crest = new Pen(Color.White,6)) {
                crest.StartCap = crest.EndCap = LineCap.Round;
                g.DrawBezier(crest,100,227,126,221,148,205,191,205);
            }
            g.ResetTransform();
            using (var small = new Bitmap(size,size))
            using (var d = Graphics.FromImage(small))
            using (var outStream = new MemoryStream()) {
                d.InterpolationMode = InterpolationMode.HighQualityBicubic;
                d.PixelOffsetMode = PixelOffsetMode.HighQuality;
                d.DrawImage(b,new Rectangle(0,0,size,size));
                small.Save(outStream, ImageFormat.Png);
                return outStream.ToArray();
            }
        }
    }
    static void Main(){
        int[] sizes={16,20,24,32,40,48,64,128,256};
        using (var w = new BinaryWriter(File.Create("tide.ico"))) {
            w.Write((short)0); w.Write((short)1); w.Write((short)sizes.Length);
            int offset=6+16*sizes.Length;
            var payload = new System.Collections.Generic.List<byte[]>();
            foreach (int size in sizes) {
                var png=Draw(size);
                if(size==256) File.WriteAllBytes("icon.png",png);
                payload.Add(png);
                w.Write((byte)size); w.Write((byte)size);
                w.Write((short)0); w.Write((short)1); w.Write((short)32);
                w.Write(png.Length); w.Write(offset);
                offset+=png.Length;
            }
            foreach(byte[] png in payload) w.Write(png);
        }
    }
}
