import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.Random;
import javax.imageio.ImageIO;

public class SoundProfileFrame {

    static final int W = 2172;
    static final int H = 724;

    static final Color DARK = new Color(25, 25, 30, 255);
    static final Color ACCENT = new Color(120, 200, 255, 255);
    static final Color ACCENT2 = new Color(200, 60, 90, 255);
    static final Color WHITE = new Color(240, 240, 245, 255);

    static Graphics2D d;
    static Random random = new Random();

    public static void main(String[] args) throws Exception {
        BufferedImage img = new BufferedImage(W, H, BufferedImage.TYPE_INT_ARGB);
        d = img.createGraphics();

        d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        // Borda externa decorativa
        d.setColor(DARK);
        d.setStroke(new BasicStroke(10));
        d.drawRect(8, 8, W - 17, H - 17);

        d.setColor(ACCENT);
        d.setStroke(new BasicStroke(3));
        d.drawRect(22, 22, W - 45, H - 45);

        // Círculo da foto de perfil: abertura vazia + anel decorativo
        int cx = 126 + 254 / 2;
        int cy = 411 + 251 / 2;
        int rOut = 254 / 2 + 14;

        d.setColor(DARK);
        d.setStroke(new BasicStroke(8));
        d.drawOval(cx - rOut, cy - rOut, rOut * 2, rOut * 2);

        d.setColor(ACCENT2);
        d.setStroke(new BasicStroke(3));
        d.drawOval(cx - rOut + 10, cy - rOut + 10, (rOut - 10) * 2, (rOut - 10) * 2);

        // Guitarra 1 (elétrica) — canto superior esquerdo
        guitar(300, 90, 0.9, DARK);

        // Guitarra 2 (acústica) — canto inferior direito
        guitar(W - 320, H - 110, 1.1, DARK);

        // Bola 8 — borda inferior esquerda
        ball8(180, H - 90, 22);

        // Splashes chorão nas bordas
        random.setSeed(7);
        for (int x = 80; x < W - 80; x += 140) {
            splash(x, random.nextBoolean() ? 40 : H - 40, 6,
                x % 280 == 0 ? ACCENT : ACCENT2);
        }

        // Decoração inferior contínua até a extremidade direita
        d.setColor(DARK);
        d.setStroke(new BasicStroke(6));
        d.drawLine(40, H - 32, W - 40, H - 32);

        d.setColor(ACCENT);
        d.setStroke(new BasicStroke(2));
        d.drawLine(40, H - 22, W - 40, H - 22);

        d.dispose();

        ImageIO.write(img, "png", new File("soundprofile_frame.png"));
        System.out.println("Salvo: soundprofile_frame.png — 2172x724 RGBA transparente");
    }

    static void guitar(int x, int y, double scale, Color color) {
        d.setColor(color);
        d.setStroke(new BasicStroke(6));
        d.drawOval((int) (x - 40 * scale), (int) (y - 30 * scale),
            (int) (80 * scale), (int) (60 * scale));

        d.setColor(ACCENT);
        d.setStroke(new BasicStroke(3));
        d.drawOval((int) (x - 30 * scale), (int) (y - 20 * scale),
            (int) (60 * scale), (int) (40 * scale));

        d.setColor(color);
        d.setStroke(new BasicStroke(7));
        d.drawLine((int) (x + 38 * scale), (int) (y - 28 * scale),
            (int) (x + 110 * scale), (int) (y - 70 * scale));

        d.setColor(ACCENT2);
        d.setStroke(new BasicStroke(2));
        d.drawLine((int) (x + 40 * scale), (int) (y - 24 * scale),
            (int) (x + 112 * scale), (int) (y - 66 * scale));
    }

    static void ball8(int x, int y, int r) {
        d.setColor(DARK);
        d.setStroke(new BasicStroke(5));
        d.drawOval(x - r, y - r, r * 2, r * 2);

        d.setColor(new Color(255, 255, 255, 230));
        d.fillOval(x - r + 6, y - r + 6, (r - 6) * 2, (r - 6) * 2);

        d.setColor(DARK);
        d.setStroke(new BasicStroke(2));
        d.drawOval(x - 7, y - 10, 14, 8);
        d.drawOval(x - 7, y + 2, 14, 8);
    }

    static void splash(int x, int y, int n, Color color) {
        for (int i = 0; i < n; i++) {
            double a = random.nextDouble() * 2 * Math.PI;
            double rr = 4 + random.nextDouble() * 14;
            double px = x + Math.cos(a) * rr;
            double py = y + Math.sin(a) * rr;
            double s = 1.5 + random.nextDouble() * 2.5;

            d.setColor(color);
            d.fillOval((int) (px - s), (int) (py - s),
                (int) (s * 2), (int) (s * 2));
        }
    }
}