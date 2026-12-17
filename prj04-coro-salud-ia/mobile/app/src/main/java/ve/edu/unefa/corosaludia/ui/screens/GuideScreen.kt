package ve.edu.unefa.corosaludia.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import ve.edu.unefa.corosaludia.data.DispatchResponse
import ve.edu.unefa.corosaludia.data.Labels
import ve.edu.unefa.corosaludia.ui.components.Disclaimer
import ve.edu.unefa.corosaludia.ui.components.EmergencyCallButton
import ve.edu.unefa.corosaludia.ui.components.ScreenTitle
import ve.edu.unefa.corosaludia.ui.theme.CoroAmberSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroGreen
import ve.edu.unefa.corosaludia.ui.theme.CoroRed
import ve.edu.unefa.corosaludia.ui.theme.CoroRedSoft
import ve.edu.unefa.corosaludia.ui.theme.CoroTeal
import ve.edu.unefa.corosaludia.ui.theme.CoroTextMuted
import ve.edu.unefa.corosaludia.ui.viewmodels.ChatTurn
import ve.edu.unefa.corosaludia.ui.viewmodels.GuideViewModel
import ve.edu.unefa.corosaludia.ui.viewmodels.coroFactory

private val suggestions = listOf(
    "Tengo fiebre y dolor de cabeza",
    "Mi hijo tiene diarrea",
    "¿Dónde hay un pediatra de guardia?",
)

/** Orientador sanitario (chat con el motor multi-agente). */
@Composable
fun GuideScreen() {
    val vm: GuideViewModel = viewModel(factory = coroFactory { GuideViewModel(it) })
    val state by vm.state.collectAsStateWithLifecycle()
    val listState = rememberLazyListState()

    LaunchedEffect(state.turns.size) {
        if (state.turns.isNotEmpty()) listState.animateScrollToItem(state.turns.size)
    }

    Column(Modifier.fillMaxSize()) {
        LazyColumn(
            state = listState,
            modifier = Modifier.weight(1f),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item {
                ScreenTitle("Orientador sanitario", "¿En qué te orientamos?", "Describe síntomas o pregunta dónde atenderte. No escribas nombres, cédulas ni teléfonos.")
                if (state.turns.isEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.padding(top = 8.dp)) {
                        suggestions.forEach { s -> AssistChip(onClick = { vm.send(s) }, label = { Text(s) }) }
                    }
                }
            }
            items(state.turns, key = { it.id }) { turn ->
                when (turn) {
                    is ChatTurn.User -> Bubble(turn.text, CoroGreen, Color.White, Alignment.CenterEnd)
                    is ChatTurn.Failure -> Bubble(turn.text, CoroAmberSoft, Color.Black, Alignment.CenterStart)
                    is ChatTurn.Bot -> BotAnswer(turn.response)
                }
            }
        }
        if (state.sending) LinearProgressIndicator(Modifier.fillMaxWidth())
        Row(Modifier.padding(8.dp), verticalAlignment = Alignment.CenterVertically) {
            OutlinedTextField(
                value = state.draft,
                onValueChange = vm::onDraft,
                modifier = Modifier.weight(1f),
                placeholder = { Text("Escribe tu consulta") },
                maxLines = 4,
            )
            IconButton(onClick = { vm.send() }, enabled = state.draft.trim().length >= 2 && !state.sending) {
                Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Enviar")
            }
        }
    }
}

@Composable
private fun Bubble(text: String, bg: Color, fg: Color, align: Alignment) {
    Box(Modifier.fillMaxWidth(), contentAlignment = align) {
        Text(
            text,
            color = fg,
            modifier = Modifier
                .widthIn(max = 300.dp)
                .background(bg, RoundedCornerShape(16.dp))
                .padding(12.dp),
        )
    }
}

@Composable
private fun BotAnswer(r: DispatchResponse) {
    val context = LocalContext.current
    val bg = if (r.redFlag) CoroRedSoft else Color(0xFFF0FDFA)
    Column(
        Modifier
            .fillMaxWidth()
            .background(bg, RoundedCornerShape(16.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Text(
            if (r.redFlag) "⚠️ POSIBLE EMERGENCIA" else "ORIENTACIÓN",
            color = if (r.redFlag) CoroRed else CoroTeal,
            fontWeight = FontWeight.Bold,
            fontSize = 12.sp,
        )
        Text(r.message, fontSize = 14.sp, lineHeight = 20.sp)
        if (r.redFlag) EmergencyCallButton(context)
        if (!r.sources.isNullOrEmpty()) {
            Text("Fuentes: " + r.sources.joinToString(" · ") { it.title + if (it.isDemo) " (demo)" else "" }, fontSize = 11.sp, color = CoroTextMuted)
        }
        Disclaimer(r.disclaimer)
    }
}

/** Utilidad para mostrar guardias legibles (usada en tarjetas de centros). */
fun guardsText(codes: List<String>?) = codes.orEmpty().joinToString(", ") { Labels.specialtyOf(it) }
