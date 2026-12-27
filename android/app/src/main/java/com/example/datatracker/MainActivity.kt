package com.example.datatracker

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import com.example.datatracker.ui.TrackerScreen
import com.example.datatracker.ui.TrackerViewModel
import com.example.datatracker.ui.theme.DataTrackerTheme

class MainActivity : ComponentActivity() {

    private val viewModel: TrackerViewModel by viewModels {
        TrackerViewModel.Factory(
            (application as DataTrackerApplication).database.dataEntryDao()
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            DataTrackerTheme {
                TrackerScreen(viewModel = viewModel)
            }
        }
    }
}
