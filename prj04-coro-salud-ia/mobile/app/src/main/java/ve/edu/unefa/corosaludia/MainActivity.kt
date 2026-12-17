package ve.edu.unefa.corosaludia

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Event
import androidx.compose.material.icons.filled.LocalHospital
import androidx.compose.material.icons.filled.MedicalServices
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import ve.edu.unefa.corosaludia.ui.components.dial
import ve.edu.unefa.corosaludia.ui.screens.CampaignsScreen
import ve.edu.unefa.corosaludia.ui.screens.GuideScreen
import ve.edu.unefa.corosaludia.ui.screens.NearbyScreen
import ve.edu.unefa.corosaludia.ui.screens.RadarScreen
import ve.edu.unefa.corosaludia.ui.screens.VerifyScreen
import ve.edu.unefa.corosaludia.ui.theme.CoroRed
import ve.edu.unefa.corosaludia.ui.theme.CoroSaludTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CoroSaludTheme { CoroSaludRoot() }
        }
    }
}

private data class NavItem(val route: String, val label: String, val icon: ImageVector)

private val navItems = listOf(
    NavItem("cerca", "Cerca", Icons.Filled.LocalHospital),
    NavItem("orientar", "Orientar", Icons.Filled.MedicalServices),
    NavItem("jornadas", "Jornadas", Icons.Filled.Event),
    NavItem("radar", "Radar", Icons.Filled.NotificationsActive),
    NavItem("verificar", "Verificar", Icons.Filled.QrCodeScanner),
)

@Composable
fun CoroSaludRoot() {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route
    val snackbar = remember { SnackbarHostState() }
    val context = LocalContext.current

    Scaffold(
        topBar = {
            // Franja de emergencia siempre visible (Documento Maestro: derivación inmediata).
            Column(
                Modifier
                    .fillMaxWidth()
                    .background(CoroRed)
                    .clickable(role = Role.Button, onClickLabel = "Llamar al 911") { dial(context, "911") }
                    .padding(horizontal = 16.dp, vertical = 8.dp),
            ) {
                Text("Emergencia: 911 y 171 · Hospital Universitario Dr. Alfredo Van Grieken", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                Text("Orientación preventiva · No diagnóstico ni recetas", color = Color.White.copy(alpha = 0.85f), fontSize = 11.sp)
            }
        },
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            NavigationBar {
                navItems.forEach { item ->
                    NavigationBarItem(
                        selected = currentRoute == item.route,
                        onClick = {
                            navController.navigate(item.route) {
                                launchSingleTop = true
                                popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                restoreState = true
                            }
                        },
                        icon = { Icon(item.icon, contentDescription = item.label) },
                        label = { Text(item.label) },
                    )
                }
            }
        },
    ) { padding ->
        NavHost(navController = navController, startDestination = "cerca", modifier = Modifier.padding(padding)) {
            composable("cerca") { NearbyScreen(snackbar) }
            composable("orientar") { GuideScreen() }
            composable("jornadas") { CampaignsScreen(snackbar) }
            composable("radar") { RadarScreen(snackbar) }
            composable("verificar") { VerifyScreen(snackbar) }
        }
    }
}
