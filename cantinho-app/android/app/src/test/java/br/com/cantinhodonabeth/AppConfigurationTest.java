package br.com.cantinhodonabeth;

import static org.junit.Assert.assertTrue;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.Test;

public class AppConfigurationTest {

    @Test
    public void manifestAllowsInternetAndWhatsApp() throws Exception {
        File manifest = new File("src/main/AndroidManifest.xml");
        String content = Files.readString(manifest.toPath(), StandardCharsets.UTF_8);

        assertTrue(content.contains("android.permission.INTERNET"));
        assertTrue(content.contains("com.whatsapp"));
        assertTrue(content.contains("com.whatsapp.w4b"));
    }

    @Test
    public void resourcesExposeOfficialAppNameAndPackage() throws Exception {
        File strings = new File("src/main/res/values/strings.xml");
        String content = Files.readString(strings.toPath(), StandardCharsets.UTF_8);

        assertTrue(content.contains("Cantinho da Dona Beth"));
        assertTrue(content.contains("br.com.cantinhodonabeth"));
    }
}
