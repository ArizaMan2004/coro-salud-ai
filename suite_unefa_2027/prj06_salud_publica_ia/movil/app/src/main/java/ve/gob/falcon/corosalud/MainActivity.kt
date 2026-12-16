package ve.gob.falcon.corosalud

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LocalHospital
import androidx.compose.material.icons.filled.MedicalServices
import androidx.compose.material.icons.filled.Medication
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import ve.gob.falcon.corosalud.screens.FacilitiesScreen
import ve.gob.falcon.corosalud.screens.HomeScreen
import ve.gob.falcon.corosalud.screens.OrientationScreen
import ve.gob.falcon.corosalud.screens.RadarScreen
import ve.gob.falcon.corosalud.screens.SuppliesScreen
import ve.gob.falcon.corosalud.ui.theme.CoroSaludTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CoroSaludTheme {
                CoroSaludApp()
            }
        }
    }
}

data class NavItem(val route: String, val label: String, val icon: ImageVector)

private val navItems = listOf(
    NavItem("inicio", "Inicio", Icons.Filled.Home),
    NavItem("orientador", "Orientar", Icons.Filled.MedicalServices),
    NavItem("centros", "Centros", Icons.Filled.LocalHospital),
    NavItem("insumos", "Insumos", Icons.Filled.Medication),
    NavItem("radar", "Radar", Icons.Filled.NotificationsActive),
)

@Composable
fun CoroSaludApp() {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route

    Scaffold(
        bottomBar = {
            NavigationBar {
                navItems.forEach { item ->
                    NavigationBarItem(
                        selected = currentRoute == item.route,
                        onClick = {
                            navController.navigate(item.route) {
                                launchSingleTop = true
                                popUpTo(navController.graph.startDestinationId) { saveState = true }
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
        NavHost(
            navController = navController,
            startDestination = "inicio",
            modifier = Modifier.padding(padding),
        ) {
            composable("inicio") { HomeScreen() }
            composable("orientador") { OrientationScreen() }
            composable("centros") { FacilitiesScreen() }
            composable("insumos") { SuppliesScreen() }
            composable("radar") { RadarScreen() }
        }
    }
}
